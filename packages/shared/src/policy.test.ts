import { describe, expect, it } from 'vitest';
import {
  creditPolicyOverrideSchema,
  creditPolicySchema,
  DEFAULT_POLICY,
  mergePolicy,
} from './index.js';

describe('DEFAULT_POLICY', () => {
  it('parses with its own schema', () => {
    expect(creditPolicySchema.parse(DEFAULT_POLICY)).toEqual(DEFAULT_POLICY);
  });

  it('credits every category except OTHER', () => {
    expect(DEFAULT_POLICY.creditableCategoryTypes).not.toContain('OTHER');
    expect(DEFAULT_POLICY.creditableCategoryTypes).toHaveLength(6);
  });

  it('cannot be mutated by a consumer', () => {
    expect(Object.isFrozen(DEFAULT_POLICY)).toBe(true);
    expect(Object.isFrozen(DEFAULT_POLICY.excludedStatuses)).toBe(true);
  });
});

describe('creditPolicySchema', () => {
  it('rejects an invalid fallback at its path', () => {
    const result = creditPolicySchema.safeParse({
      ...DEFAULT_POLICY,
      noBillingPeriodFallback: 'weekly',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['noBillingPeriodFallback']);
  });

  it('rejects a missing key', () => {
    const rest: Record<string, unknown> = { ...DEFAULT_POLICY };
    delete rest.minimumOutageHours;
    const result = creditPolicySchema.safeParse(rest);
    expect(result.error?.issues[0]?.path).toEqual(['minimumOutageHours']);
  });
});

describe('creditPolicyOverrideSchema', () => {
  it('accepts an empty override', () => {
    expect(creditPolicyOverrideSchema.parse({})).toEqual({});
  });

  it('rejects an unknown key and names it', () => {
    const result = creditPolicyOverrideSchema.safeParse({ minimumOutageHour: 2 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      code: 'unrecognized_keys',
      keys: ['minimumOutageHour'],
    });
  });

  it('accepts UNKNOWN so an ISP can target unrecognised gaiia values', () => {
    expect(creditPolicyOverrideSchema.parse({ excludedStatuses: ['PENDING', 'UNKNOWN'] })).toEqual({
      excludedStatuses: ['PENDING', 'UNKNOWN'],
    });
  });

  it('rejects a bad value at its path', () => {
    const result = creditPolicyOverrideSchema.safeParse({ excludedStatuses: ['GONE'] });
    expect(result.error?.issues[0]?.path).toEqual(['excludedStatuses', 0]);
  });
});

describe('mergePolicy', () => {
  it('returns the defaults for an empty override', () => {
    expect(mergePolicy({})).toEqual(DEFAULT_POLICY);
  });

  it('changes only the overridden keys', () => {
    const merged = mergePolicy({ minimumOutageHours: 2, creditableProductTypes: ['DEBIT', 'FEE'] });
    expect(merged).toEqual({
      ...DEFAULT_POLICY,
      minimumOutageHours: 2,
      creditableProductTypes: ['DEBIT', 'FEE'],
    });
  });

  it('keeps the default for a key explicitly set to undefined', () => {
    expect(mergePolicy({ minimumOutageHours: undefined })).toEqual(DEFAULT_POLICY);
  });

  it('allows overriding a nullable key back to null', () => {
    const merged = mergePolicy({ noticeRequiredContactSubscription: 'account-updates' });
    expect(merged.noticeRequiredContactSubscription).toBe('account-updates');
    expect(mergePolicy({ noticeRequiredContactSubscription: null })).toEqual(DEFAULT_POLICY);
  });

  it('rejects an unknown key that slipped past the type checker', () => {
    const fromJson = { minimumOutageHours: 2, roundUp: false };
    expect(() => mergePolicy(fromJson)).toThrow(/roundUp/);
  });
});
