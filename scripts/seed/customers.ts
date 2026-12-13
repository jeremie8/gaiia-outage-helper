import type { GaiiaClient } from '../../apps/api/src/gaiia/client.js';
import {
  AssignBillingSubscriptionsDocument,
  CreateAccountDocument,
  SeedCustomerAccountsDocument,
  SeedProductVersionsDocument,
  type BillingSubscriptionInput,
  type CreateAccountInput,
} from '../../apps/api/src/gaiia/generated/graphql.js';
import { MAX_PAGE_SIZE, paginate } from '../../apps/api/src/gaiia/paginate.js';
import {
  CUSTOMER_SEEDS,
  chooseProductVersions,
  missingLines,
  needsBillingCycle,
  planAccount,
  PROBE_SEED,
  probeResult,
  type CustomerSeed,
  type ExistingSubscription,
  type Preferences,
  type ProbeResult,
} from './customer-plan.js';
import type { LineStart } from './incident-b-plan.js';
import { throwOnErrors, type SeedLogger } from './incident-a.js';

const EMAIL_PREFIX = 'jv-poc-seed-';
const BILLING_CYCLE_DISABLED = 'DISABLED_BILLING_CYCLE_NEEDS_PENDING_STATUS';

const PREFERENCES: Record<
  Preferences,
  { smsMessagingEnabled: boolean; emailMessagingEnabled: boolean }
> = {
  'email only': { smsMessagingEnabled: false, emailMessagingEnabled: true },
  'SMS + email': { smsMessagingEnabled: true, emailMessagingEnabled: true },
  'opted out': { smsMessagingEnabled: false, emailMessagingEnabled: false },
};

export interface CustomersSummary {
  accountsCreated: number;
  accountsExisting: number;
  subscriptionsCreated: number;
  subscriptionsExisting: number;
  skipped: string[];
  billingCycleProbe: ProbeResult;
  accountIds: string[];
  lineStarts: LineStart[];
}

function accountInput(seed: CustomerSeed): CreateAccountInput {
  return {
    name: seed.name,
    primaryContact: {
      firstName: 'JV-POC',
      lastName: `Seed ${seed.number}`,
      email: `${EMAIL_PREFIX}${seed.number}@example.com`,
      mobilePhone: `+1555000${seed.number.padStart(4, '0')}`,
    },
    communicationPreferences: { ...PREFERENCES[seed.preferences], languagePreference: 'EN' },
    physicalAddress: {
      line1: '100 Seed Street',
      premise: '100',
      thoroughfare: 'Seed Street',
      postalCode: '89119',
      locality: 'Las Vegas',
      county: 'Clark County',
      region: 'NV',
      country: 'USA',
    },
    // Required tenant custom field (accountCustomFieldDefinitions), keyed by name.
    customFields: { 'Facilities Location': 'Unknown' },
  };
}

async function fetchSeedAccounts(client: GaiiaClient) {
  const nodes = await paginate(
    async ({ first, after }) =>
      (
        await client.requestUncheckedForSeed(SeedCustomerAccountsDocument, {
          first,
          after,
          emailPrefix: EMAIL_PREFIX,
          subscriptionsFirst: MAX_PAGE_SIZE.billingSubscriptions,
        })
      ).accounts,
    { maxPageSize: MAX_PAGE_SIZE.default },
  );
  for (const node of nodes) {
    if (node.billingSubscriptions.pageInfo.hasNextPage) {
      throw new Error(`Seed account ${node.id} has too many subscriptions`);
    }
  }
  return nodes;
}

async function fetchProductVersions(client: GaiiaClient) {
  return paginate(
    async ({ first, after }) =>
      (await client.requestUncheckedForSeed(SeedProductVersionsDocument, { first, after }))
        .productVersions,
    { maxPageSize: MAX_PAGE_SIZE.default },
  );
}

async function assign(client: GaiiaClient, inputs: BillingSubscriptionInput[]) {
  const { assignBillingSubscriptions: result } = await client.requestUncheckedForSeed(
    AssignBillingSubscriptionsDocument,
    { input: { billingSubscriptions: inputs } },
  );
  return result;
}

export async function seedCustomers(
  client: GaiiaClient,
  log: SeedLogger,
): Promise<CustomersSummary> {
  const versions = chooseProductVersions(await fetchProductVersions(client));
  const accounts = await fetchSeedAccounts(client);
  const summary: CustomersSummary = {
    accountsCreated: 0,
    accountsExisting: 0,
    subscriptionsCreated: 0,
    subscriptionsExisting: 0,
    skipped: [],
    billingCycleProbe: 'not run',
    accountIds: [],
    lineStarts: [],
  };

  for (const seed of CUSTOMER_SEEDS) {
    const skip = (reason: string) => {
      summary.skipped.push(`${seed.name}: ${reason}`);
      log(`${seed.name}: skipped, ${reason}`);
    };
    const resolved = seed.lines.flatMap((line) => {
      const version = versions[line.role];
      return version ? [{ line, version }] : [];
    });
    if (resolved.length < seed.lines.length) {
      const roles = seed.lines.filter((line) => !versions[line.role]).map((line) => line.role);
      skip(`no usable ${roles.join(', ')} product version in the sandbox`);
      continue;
    }
    if (summary.billingCycleProbe === 'pending only' && needsBillingCycle(seed)) {
      skip(`${BILLING_CYCLE_DISABLED} on the probe account`);
      continue;
    }

    const accountPlan = planAccount(seed, accounts);
    let accountId: string;
    let subscriptions: (ExistingSubscription & LineStart)[] = [];
    if (accountPlan.action === 'existing') {
      accountId = accountPlan.account.id;
      subscriptions = accountPlan.account.billingSubscriptions.nodes;
      summary.accountsExisting += 1;
    } else {
      const { createAccount } = await client.requestUncheckedForSeed(CreateAccountDocument, {
        input: accountInput(seed),
      });
      throwOnErrors(`createAccount "${seed.name}"`, createAccount.errors);
      if (!createAccount.account)
        throw new Error(`createAccount "${seed.name}" returned no account`);
      accountId = createAccount.account.id;
      summary.accountsCreated += 1;
      log(`${seed.name}: created #${createAccount.account.readableId} (${accountId})`);
    }

    const missing = new Set(missingLines(seed, subscriptions));
    summary.subscriptionsExisting += seed.lines.length - missing.size;
    if (missing.size) {
      const inputs = resolved
        .filter(({ line }) => missing.has(line))
        .map(({ line, version }): BillingSubscriptionInput => ({
          entityId: accountId,
          productVersionId: version.id,
          name: line.name,
          status: line.status,
          ...line.overrides?.(version),
        }));
      let result = await assign(client, inputs);
      const cycleDisabled = result.errors?.some((e) => e.code === BILLING_CYCLE_DISABLED);
      if (seed === PROBE_SEED && cycleDisabled) {
        log(`${seed.name}: ${BILLING_CYCLE_DISABLED}, assigning as PENDING instead`);
        result = await assign(
          client,
          inputs.map((input) => ({ ...input, status: 'PENDING' })),
        );
      }
      throwOnErrors(`assignBillingSubscriptions "${seed.name}"`, result.errors);
      const assigned = result.billingSubscriptions ?? [];
      subscriptions = [...subscriptions, ...assigned];
      summary.subscriptionsCreated += assigned.length;
      for (const s of assigned) log(`  ${s.name}: assigned ${s.status} (${s.id})`);
    }
    if (seed === PROBE_SEED) summary.billingCycleProbe = probeResult(subscriptions);
    summary.accountIds.push(accountId);
    summary.lineStarts.push(
      ...subscriptions
        .filter((s) => s.status !== 'CANCELLED' && seed.lines.some((l) => l.name === s.name))
        .map(({ assignedAt, activatedAt }) => ({ assignedAt, activatedAt })),
    );
  }
  return summary;
}
