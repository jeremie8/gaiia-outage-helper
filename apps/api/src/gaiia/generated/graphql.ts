import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** The addImpactedAccountsToIncident mutation's expected error codes. */
export type AddImpactedAccountsToIncidentErrorCode =
  /** Some accounts that were included in the input do not exist. */
  | 'SOME_ACCOUNTS_DO_NOT_EXIST';

/** The input required to add impacted accounts to an incident. */
export type AddImpactedAccountsToIncidentInput = {
  /** The unique IDs of the impacted accounts to add. */
  accountIds: Array<string>;
  /** The incident's unique ID. */
  incidentId: string;
};

/** Filter boolean values. */
export type BooleanFilter = {
  /** Boolean value must be the same as the filter. */
  equals?: boolean | null | undefined;
};

/** The input required to create an incident. */
export type CreateIncidentInput = {
  /** The incident's description. */
  description?: string | null | undefined;
  /** The incident's estimated resolved at timestamp. */
  estimatedResolvedAt?: string | null | undefined;
  /** The incident's impacted network site unique IDs. */
  impactedNetworkSiteIds?: Array<string> | null | undefined;
  /** The incident's name. */
  name: string;
  /** The incident's procedure template unique IDs. */
  procedureTemplateIds?: Array<string> | null | undefined;
  /** The incident's end timestamp. */
  resolvedAt?: string | null | undefined;
  /** The incident's severity. */
  severity?: IncidentSeverity | null | undefined;
  /** The incident's start timestamp. */
  startedAt: string;
  /** The incident's status. */
  status?: IncidentStatus | null | undefined;
};

/** The input required to create a note. */
export type CreateNoteInput = {
  /** The note's content. */
  content: string;
  /** Whether the note should be pinned. */
  isPinned?: boolean | null | undefined;
  /** The note's linked entity ID. */
  linkedEntityId: string;
  /** The note's linked entity type. */
  linkedEntityType: NoteSupportedEntityType;
  /** The note's parent note ID. */
  parentNoteId?: string | null | undefined;
};

/** The currencies. */
export type Currency =
  /** Argentine Peso. */
  | 'ARS'
  /** Bermudian Dollar. */
  | 'BMD'
  /** Canadian Dollar. */
  | 'CAD'
  /** Colombian Peso. */
  | 'COP'
  /** Euro. */
  | 'EUR'
  /** Great Britain Pound. */
  | 'GBP'
  /** United States Dollar. */
  | 'USD';

/** Available filters for incidents. */
export type IncidentFilter = {
  /** Filter by archived status. When not set, only non-archived incidents are returned. */
  isArchived?: BooleanFilter | null | undefined;
  /** Filter incidents by name. */
  name?: StringFilter | null | undefined;
  /** Filter on the incident's severity field. */
  severity?: IncidentSeverityFilter | null | undefined;
  /** Filter on the incident's status field. */
  status?: IncidentStatusFilter | null | undefined;
};

/** The different incident severities. */
export type IncidentSeverity =
  /** Critical severity. */
  | 'CRITICAL'
  /** High severity. */
  | 'HIGH'
  /** Low severity. */
  | 'LOW'
  /** Normal severity. */
  | 'NORMAL';

/** Available filters for incident severities. */
export type IncidentSeverityFilter = {
  /** Filtering for a severity. */
  equals?: IncidentSeverity | null | undefined;
  /** Filtering for many severities. */
  in?: Array<IncidentSeverity> | null | undefined;
  /** Filtering out a severity. */
  not?: IncidentSeverity | null | undefined;
  /** Filtering out many severities. */
  notIn?: Array<IncidentSeverity> | null | undefined;
};

/** The different incident statuses. */
export type IncidentStatus =
  /** Ongoing status. */
  | 'ONGOING'
  /** Potential status. */
  | 'POTENTIAL'
  /** Resolved status. */
  | 'RESOLVED';

/** Available filters for incident statuses. */
export type IncidentStatusFilter = {
  /** Filtering for a status. */
  equals?: IncidentStatus | null | undefined;
  /** Filtering for many statuses. */
  in?: Array<IncidentStatus> | null | undefined;
  /** Filtering out a status. */
  not?: IncidentStatus | null | undefined;
  /** Filtering out many statuses. */
  notIn?: Array<IncidentStatus> | null | undefined;
};

/** The createIncident mutation's expected error codes. */
export type IncidentValidationErrorCode =
  /** Duplicate network site ids were provided. */
  | 'DUPLICATE_NETWORK_SITE'
  /** One or more incident date fields are invalid. */
  | 'INVALID_DATE';

/** The different note supported entity types. */
export type NoteSupportedEntityType =
  /** Account. */
  | 'ACCOUNT'
  /** Address. */
  | 'ADDRESS'
  /** Commercial account. */
  | 'COMMERCIAL_ACCOUNT'
  /** Incident. */
  | 'INCIDENT'
  /** Network site. */
  | 'NETWORK_SITE'
  /** Property. */
  | 'PROPERTY'
  /** Property group. */
  | 'PROPERTY_GROUP';

/** Define the different payment strategies. */
export type PaymentStrategy =
  /** Payment is done once. */
  | 'ONE_TIME'
  /** Payment is done in advance. */
  | 'PREPAID'
  /** Payment is done on a recurring basis. */
  | 'RECURRING';

/** The percentage application type for the product version. */
export type PercentageApplicationType =
  /** The percentage is included in the gross total amount. i.e. 100$ / (1 - 10%) = 111.11$, the fee is 11.11$ so 10% of the total amount. */
  | 'PERCENTAGE_INCLUDED_IN_GROSS_TOTAL'
  /** The percentage is applied on top of the base amount. i.e. 100$ + 10% = 110$. */
  | 'PERCENTAGE_ON_TOP_OF_BASE_AMOUNT';

/** Define the different product category types. */
export type ProductCategoryType =
  /** Internet plan product category. */
  | 'INTERNET_PLAN'
  /** Mobile Add On product category. */
  | 'MOBILE_ADD_ON'
  /** Mobile plan product category. */
  | 'MOBILE_PLAN'
  /** Other product category. */
  | 'OTHER'
  /** TV Add On product category. */
  | 'TV_ADD_ON'
  /** TV plan product category. */
  | 'TV_PLAN'
  /** Voice plan product category. */
  | 'VOICE_PLAN';

/** Define the different product types. */
export type ProductType =
  /** The product is a debit. */
  | 'DEBIT'
  /** The product is a discount. */
  | 'DISCOUNT'
  /** The product is a fee. */
  | 'FEE';

/** Filter strings. */
export type StringFilter = {
  /** String contains a substring. */
  contains?: string | null | undefined;
  /** String ends with the substring. */
  endsWith?: string | null | undefined;
  /** String must be equal to the filter. */
  equals?: string | null | undefined;
  /** String must match one of the options. */
  in?: Array<string> | null | undefined;
  /** String is different from the filter. */
  not?: string | null | undefined;
  /** String must not match any option. */
  notIn?: Array<string> | null | undefined;
  /** String starts with the substring. */
  startsWith?: string | null | undefined;
};

/** The different subscription's status. */
export type SubscriptionStatus =
  /** Active status. */
  | 'ACTIVE'
  /** Cancelled status. */
  | 'CANCELLED'
  /** Pending status. */
  | 'PENDING'
  /** Suspended status. */
  | 'SUSPENDED';

/** The input required to update an incident. */
export type UpdateIncidentInput = {
  /** The incident's description. */
  description?: string | null | undefined;
  /** The incident's estimated resolved timestamp. */
  estimatedResolvedAt?: string | null | undefined;
  /** The incident's unique ID. */
  id: string;
  /** The incident's impacted network site unique IDs. */
  impactedNetworkSiteIds?: Array<string> | null | undefined;
  /** The incident's name. */
  name?: string | null | undefined;
  /** The incident's end timestamp. */
  resolvedAt?: string | null | undefined;
  /** The incident's severity. */
  severity?: IncidentSeverity | null | undefined;
  /** The incident's start timestamp. */
  startedAt: string;
  /** The incident's status. */
  status?: IncidentStatus | null | undefined;
};

/** Define the different usage types. */
export type UsageType =
  /** The usage is licensed. */
  | 'LICENSED'
  /** The usage is metered. */
  | 'METERED';

export type AccountForCreditQueryVariables = Exact<{
  id: string;
  first: number;
  after?: string | null | undefined;
}>;


export type AccountForCreditQuery = { account: { id: string, readableId: number, displayName: string, communicationPreferences: { smsMessagingEnabled: boolean, emailMessagingEnabled: boolean }, primaryContact: { email: string, mobilePhone: string | null, communicationTypeSubscriptions: Array<string> }, billingSettings: { billingCycleEnabled: boolean, billingPeriodDay: number | null, invoiceDay: number | null, currency: Currency }, billingSubscriptions: { nodes: Array<{ id: string, status: SubscriptionStatus, quantity: number, assignedAt: string, activatedAt: string | null, suspendedAt: string | null, unassignedAt: string | null, customPrice: { priceInCents: number, reason: string } | null, discountedPrice: { priceInCents: number, reason: string } | null, customPercent: { percent: number, reason: string } | null, productVersion: { id: string, price: number, currency: Currency, paymentStrategy: PaymentStrategy, usageType: UsageType | null, percentage: number | null, percentageApplicationType: PercentageApplicationType | null, product: { name: string, type: ProductType, numberOfRecurrences: number | null, productCategory: { name: string, type: ProductCategoryType } } } }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } } | null };

export type AccountNotesQueryVariables = Exact<{
  id: string;
  first: number;
  after?: string | null | undefined;
}>;


export type AccountNotesQuery = { account: { id: string, notes: { nodes: Array<{ id: string, content: string, createdAt: string }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } } | null };

export type AddImpactedAccountsMutationVariables = Exact<{
  input: AddImpactedAccountsToIncidentInput;
}>;


export type AddImpactedAccountsMutation = { addImpactedAccountsToIncident: { numberOfNewlyAddedAccounts: number | null, errors: Array<{ code: AddImpactedAccountsToIncidentErrorCode, message: string }> | null } };

export type CreateIncidentMutationVariables = Exact<{
  input: CreateIncidentInput;
}>;


export type CreateIncidentMutation = { createIncident: { incident: { id: string } | null, errors: Array<{ code: IncidentValidationErrorCode, message: string }> | null } };

export type CreateNoteMutationVariables = Exact<{
  input: CreateNoteInput;
}>;


export type CreateNoteMutation = { createNote: { note: { id: string, content: string, createdAt: string } | null } };

export type IncidentWithImpactedAccountsQueryVariables = Exact<{
  id: string;
  first: number;
  after?: string | null | undefined;
}>;


export type IncidentWithImpactedAccountsQuery = { incident: { id: string, readableId: number, name: string, status: IncidentStatus, severity: IncidentSeverity, startedAt: string, resolvedAt: string | null, estimatedResolvedAt: string | null, impactedAccounts: { nodes: Array<{ id: string, addition: { id: string } | null, account: { id: string, readableId: number, displayName: string } }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } } };

export type ListIncidentsQueryVariables = Exact<{
  first: number;
  after?: string | null | undefined;
  filters?: IncidentFilter | null | undefined;
}>;


export type ListIncidentsQuery = { incidents: { nodes: Array<{ id: string, readableId: number, name: string, status: IncidentStatus, severity: IncidentSeverity, startedAt: string, resolvedAt: string | null, estimatedResolvedAt: string | null }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } };

export type SeedCandidateAccountsQueryVariables = Exact<{
  first: number;
  after?: string | null | undefined;
  subscriptionsFirst: number;
}>;


export type SeedCandidateAccountsQuery = { accounts: { nodes: Array<{ id: string, readableId: number, displayName: string, communicationPreferences: { smsMessagingEnabled: boolean, emailMessagingEnabled: boolean }, billingSettings: { billingPeriodDay: number | null }, billingSubscriptions: { nodes: Array<{ status: SubscriptionStatus, productVersion: { product: { name: string, type: ProductType, productCategory: { type: ProductCategoryType } } } }>, pageInfo: { hasNextPage: boolean } } }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } };

export type UpdateIncidentMutationVariables = Exact<{
  input: UpdateIncidentInput;
}>;


export type UpdateIncidentMutation = { updateIncident: { incident: { id: string } | null, errors: Array<{ code: IncidentValidationErrorCode, message: string }> | null } };


export const AccountForCreditDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"AccountForCredit"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GlobalID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"account"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"displayName"}},{"kind":"Field","name":{"kind":"Name","value":"communicationPreferences"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"smsMessagingEnabled"}},{"kind":"Field","name":{"kind":"Name","value":"emailMessagingEnabled"}}]}},{"kind":"Field","name":{"kind":"Name","value":"primaryContact"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"mobilePhone"}},{"kind":"Field","name":{"kind":"Name","value":"communicationTypeSubscriptions"}}]}},{"kind":"Field","name":{"kind":"Name","value":"billingSettings"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"billingCycleEnabled"}},{"kind":"Field","name":{"kind":"Name","value":"billingPeriodDay"}},{"kind":"Field","name":{"kind":"Name","value":"invoiceDay"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}}]}},{"kind":"Field","name":{"kind":"Name","value":"billingSubscriptions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"quantity"}},{"kind":"Field","name":{"kind":"Name","value":"assignedAt"}},{"kind":"Field","name":{"kind":"Name","value":"activatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"suspendedAt"}},{"kind":"Field","name":{"kind":"Name","value":"unassignedAt"}},{"kind":"Field","name":{"kind":"Name","value":"customPrice"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"priceInCents"}},{"kind":"Field","name":{"kind":"Name","value":"reason"}}]}},{"kind":"Field","name":{"kind":"Name","value":"discountedPrice"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"priceInCents"}},{"kind":"Field","name":{"kind":"Name","value":"reason"}}]}},{"kind":"Field","name":{"kind":"Name","value":"customPercent"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"percent"}},{"kind":"Field","name":{"kind":"Name","value":"reason"}}]}},{"kind":"Field","name":{"kind":"Name","value":"productVersion"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"price"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"paymentStrategy"}},{"kind":"Field","name":{"kind":"Name","value":"usageType"}},{"kind":"Field","name":{"kind":"Name","value":"percentage"}},{"kind":"Field","name":{"kind":"Name","value":"percentageApplicationType"}},{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"numberOfRecurrences"}},{"kind":"Field","name":{"kind":"Name","value":"productCategory"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]}}]} as unknown as DocumentNode<AccountForCreditQuery, AccountForCreditQueryVariables>;
export const AccountNotesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"AccountNotes"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GlobalID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"account"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"notes"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"isDeleted"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"equals"},"value":{"kind":"BooleanValue","value":false}}]}},{"kind":"ObjectField","name":{"kind":"Name","value":"isReply"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"equals"},"value":{"kind":"BooleanValue","value":false}}]}}]}},{"kind":"Argument","name":{"kind":"Name","value":"orderBy"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"CREATED_AT"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"DESC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"content"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]}}]} as unknown as DocumentNode<AccountNotesQuery, AccountNotesQueryVariables>;
export const AddImpactedAccountsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AddImpactedAccounts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AddImpactedAccountsToIncidentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"addImpactedAccountsToIncident"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"numberOfNewlyAddedAccounts"}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<AddImpactedAccountsMutation, AddImpactedAccountsMutationVariables>;
export const CreateIncidentDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateIncident"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateIncidentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createIncident"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"incident"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<CreateIncidentMutation, CreateIncidentMutationVariables>;
export const CreateNoteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateNote"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateNoteInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createNote"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"note"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"content"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]}}]} as unknown as DocumentNode<CreateNoteMutation, CreateNoteMutationVariables>;
export const IncidentWithImpactedAccountsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"IncidentWithImpactedAccounts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GlobalID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"incident"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"severity"}},{"kind":"Field","name":{"kind":"Name","value":"startedAt"}},{"kind":"Field","name":{"kind":"Name","value":"resolvedAt"}},{"kind":"Field","name":{"kind":"Name","value":"estimatedResolvedAt"}},{"kind":"Field","name":{"kind":"Name","value":"impactedAccounts"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"addition"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"account"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"displayName"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]}}]} as unknown as DocumentNode<IncidentWithImpactedAccountsQuery, IncidentWithImpactedAccountsQueryVariables>;
export const ListIncidentsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ListIncidents"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filters"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"IncidentFilter"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"incidents"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filters"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"severity"}},{"kind":"Field","name":{"kind":"Name","value":"startedAt"}},{"kind":"Field","name":{"kind":"Name","value":"resolvedAt"}},{"kind":"Field","name":{"kind":"Name","value":"estimatedResolvedAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]} as unknown as DocumentNode<ListIncidentsQuery, ListIncidentsQueryVariables>;
export const SeedCandidateAccountsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"SeedCandidateAccounts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"subscriptionsFirst"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"accounts"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"displayName"}},{"kind":"Field","name":{"kind":"Name","value":"communicationPreferences"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"smsMessagingEnabled"}},{"kind":"Field","name":{"kind":"Name","value":"emailMessagingEnabled"}}]}},{"kind":"Field","name":{"kind":"Name","value":"billingSettings"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"billingPeriodDay"}}]}},{"kind":"Field","name":{"kind":"Name","value":"billingSubscriptions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"subscriptionsFirst"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"productVersion"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"productCategory"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"type"}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]} as unknown as DocumentNode<SeedCandidateAccountsQuery, SeedCandidateAccountsQueryVariables>;
export const UpdateIncidentDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateIncident"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UpdateIncidentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateIncident"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"incident"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<UpdateIncidentMutation, UpdateIncidentMutationVariables>;