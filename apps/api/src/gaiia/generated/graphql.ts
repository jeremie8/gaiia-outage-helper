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

/** The assign subscriptions' expected error codes. */
export type AssignBillingSubscriptionsErrorCode =
  /** ProductVersion should not be archived. */
  | 'ARCHIVED_PRODUCT_VERSION'
  /** Assigning a subscription with a billing anchor requires ACTIVE status. */
  | 'BILLING_ANCHOR_REQUIRES_ACTIVE_STATUS'
  /** The billing cycle anchor is too late. Its end of current period would be before today. */
  | 'BILLING_CYCLE_ANCHOR_IS_TOO_LATE'
  /** This action cannot be made because a billing cycle anchor is present on the subscription. */
  | 'BILLING_CYCLE_ANCHOR_PRESENT'
  /** Each share payer, except the subscription owner, must have its billing cycle enabled. */
  | 'BILLING_CYCLE_DISABLED_IN_SHARE_PAYERS'
  /** Cannot assign the same call routing scopes twice within the subscription. */
  | 'CALL_ROUTING_SCOPE_DUPLICATED'
  /** Cannot assign a call routing scope of LONG_DISTANCE with any INTER/INTRA state or lata scopes. */
  | 'CALL_ROUTING_SCOPE_LONG_DISTANCE_OVERLAP'
  /** Cannot assign a call routing scope of INTER/INTRA state with INTER/INTRA lata scopes. */
  | 'CALL_ROUTING_SCOPE_STATE_LATA_OVERLAP'
  /** Cannot activate subscription with anchor date in the future. */
  | 'CANNOT_ACTIVATE_SUBSCRIPTION_WITH_ANCHOR_DATE_IN_THE_FUTURE'
  /** Cannot create a subscription with a product of type fee. */
  | 'CANNOT_ASSIGN_A_FEE_PRODUCT_TO_SUBSCRIPTION'
  /** Cannot assign DIDs to a subscription that is not a voice plan. */
  | 'CANNOT_ASSIGN_DIDS_TO_NON_VOICE_SUBSCRIPTION'
  /** Cannot provide both explicit DIDs and DID ranges. Use one or the other. */
  | 'CANNOT_PROVIDE_BOTH_DIDS_AND_DID_RANGES'
  /** Cannot provide both discountedPriceInCents and priceOverrideInCents. Use discountedPriceInCents instead. */
  | 'CANNOT_PROVIDE_BOTH_DISCOUNTED_PRICE_AND_PRICE_OVERRIDE'
  /** Cannot provide both discountedPriceStrategy and priceOverrideStrategy. Use priceOverrideStrategy instead. */
  | 'CANNOT_PROVIDE_BOTH_DISCOUNTED_PRICE_STRATEGY_AND_PRICE_OVERRIDE_STRATEGY'
  /** Cannot provide both 'customPercent' and 'customPercentage'/'customPercentageReason'. Use 'customPercent' instead. */
  | 'CANNOT_PROVIDE_BOTH_NESTED_AND_FLAT_CUSTOM_PERCENT'
  /** Cannot provide both 'customPrice' and 'customPriceInCents'/'customPriceReason'. Use 'customPrice' instead. */
  | 'CANNOT_PROVIDE_BOTH_NESTED_AND_FLAT_CUSTOM_PRICE'
  /** Cannot provide both 'discountedPrice' and 'discountedPriceInCents'/'discountedPriceReason'. Use 'discountedPrice' instead. */
  | 'CANNOT_PROVIDE_BOTH_NESTED_AND_FLAT_DISCOUNTED_PRICE'
  /** Should not suspend subscriptions on entities not activated yet. */
  | 'CANNOT_SUSPEND_ON_BILLING_CYCLE_DISABLED_ENTITY'
  /** Custom percentage can only be set on percentage-based discount products. */
  | 'CUSTOM_PERCENTAGE_NOT_PERCENTAGE_DISCOUNT'
  /** Custom percentage must be between 1 and 100. */
  | 'CUSTOM_PERCENTAGE_OUT_OF_RANGE'
  /** The custom percentage reason cannot be set without a custom percentage. */
  | 'CUSTOM_PERCENTAGE_REASON_WITHOUT_PERCENTAGE'
  /** Cannot set custom price for prepaid product. */
  | 'CUSTOM_PRICE_PREPAID_PRODUCT'
  /** The custom price reason cannot be set without a custom price. */
  | 'CUSTOM_PRICE_REASON_WITHOUT_PRICE'
  /** Cannot set custom price for tiered product. */
  | 'CUSTOM_PRICE_TIERED_PRODUCT'
  /** Custom price is not allowed on a subscription with items. */
  | 'CUSTOM_PRICE_WITH_ITEMS'
  /** The suspendedAt field is deprecated. Please provide the SUSPENDED status instead. */
  | 'DEPRECATED_SUSPENDED_AT_FIELD'
  /** The following DIDs are not assigned to the target account on the inventory side: ${didIdentifiers}. */
  | 'DID_ACCOUNT_MISMATCH'
  /** The following DIDs are not available: ${didIdentifiers}. */
  | 'DID_NOT_AVAILABLE'
  /** The following DIDs were not found: ${didIdentifiers}. */
  | 'DID_NOT_FOUND'
  /** Billing cycle must be enabled to assign a subscription with a status other than PENDING. */
  | 'DISABLED_BILLING_CYCLE_NEEDS_PENDING_STATUS'
  /** Discount is not allowed when items are provided. */
  | 'DISCOUNT_WITH_ITEMS'
  /** All payers must have the same minimum amount of months to bill. */
  | 'DISTINCT_MONTHS_TO_BILL_IN_SHARE_PAYERS'
  /** The same DID (${didId}) cannot be assigned to multiple subscriptions in the same request. */
  | 'DUPLICATE_DID_ACROSS_SUBSCRIPTIONS'
  /** Share configuration should not contain the same payer more than once. */
  | 'DUPLICATE_SHARE_PAYER'
  /** Cannot send the same product version ID more than once within a subscription's items. */
  | 'DUPLICATE_SUBSCRIPTION_ITEM_PRODUCT_VERSION_IDS'
  /** When shareType is ${shareType} share value must be > 0. */
  | 'EMPTY_SHARE_VALUE'
  /** This entity type cannot be assigned a subscription directly. */
  | 'ENTITY_TYPE_NOT_SUBSCRIBABLE'
  /** The DID range ${range} is incomplete. Expected ${expectedCount} DIDs but found ${actualCount}. */
  | 'INCOMPLETE_DID_RANGE'
  /** Invalid billing subscription status. */
  | 'INVALID_BILLING_SUBSCRIPTION_STATUS'
  /** The 'from' number must be less than or equal to the 'to' number (from: ${from}, to: ${to}). */
  | 'INVALID_DID_RANGE'
  /** The custom percentage reason is required when setting a custom percentage. */
  | 'MISSING_CUSTOM_PERCENTAGE_REASON'
  /** The custom price reason is required when setting a custom price. */
  | 'MISSING_CUSTOM_PRICE_REASON'
  /** The discounted price reason cannot be set without a discounted price. */
  | 'MISSING_PRICE_OVERRIDE_REASON'
  /** More than one billing threshold is not supported yet. */
  | 'MORE_THAN_ONE_BILLING_THRESHOLD'
  /** Assigning multiple prepaid subscriptions is not supported yet ${entityId}. */
  | 'MULTIPLE_PRE_PAID_SUBSCRIPTIONS'
  /** Billing threshold value cannot be negative. */
  | 'NEGATIVE_BILLING_THRESHOLD_VALUE'
  /** Custom price cannot be negative. */
  | 'NEGATIVE_CUSTOM_PRICE'
  /** The discounted price cannot be negative. */
  | 'NEGATIVE_DISCOUNTED_PRICE'
  /** Quantity cannot be negative. */
  | 'NEGATIVE_QUANTITY'
  /** Number of recurrence delay must be 0 or greater. */
  | 'NEGATIVE_RECURRENCE_DELAY'
  /** Number of recurrence delay is only allowed for discount products. */
  | 'NUMBER_OF_RECURRENCE_DELAY_NOT_ALLOWED'
  /** Cannot create a subscription with a product with a number of recurrence delay and shares. */
  | 'NUMBER_OF_RECURRENCE_DELAY_WITH_SHARES'
  /** Number of recurrence is not allowed when items are provided. */
  | 'NUMBER_OF_RECURRENCE_NOT_ALLOWED_WITH_ITEMS'
  /** Cannot create a subscription with a product with a number of recurrence and shares. */
  | 'NUMBER_OF_RECURRENCE_WITH_SHARES'
  /** One or more entities were not found. */
  | 'ONE_OR_MORE_ENTITY_NOT_FOUND'
  /** ProductVersion should not be one time. */
  | 'ONE_TIME_PRODUCT_VERSION'
  /** DID ranges must not overlap (${rangeA} overlaps with ${rangeB}). */
  | 'OVERLAPPING_DID_RANGES'
  /** Failed to create override product version. */
  | 'OVERRIDE_PRODUCT_VERSION_CREATION_FAILED'
  /** Assigning percentage based product version is not supported yet for products that are not discounts. */
  | 'PERCENTAGE_BASED_PRODUCT_VERSION'
  /** Cannot use percentage based product with share configuration. */
  | 'PERCENTAGE_BASED_PRODUCT_VERSION_WITH_SHARES'
  /** Cannot set discounted price for discount product. */
  | 'PRICE_OVERRIDE_DISCOUNT_PRODUCT'
  /** The discounted price cannot be greater than or equal to the product price. */
  | 'PRICE_OVERRIDE_GREATER_THAN_PRODUCT_PRICE'
  /** Cannot set discounted price for non-discountable product. */
  | 'PRICE_OVERRIDE_NON_DISCOUNTABLE_PRODUCT'
  /** Cannot set discounted price for prepaid product. */
  | 'PRICE_OVERRIDE_PREPAID_PRODUCT'
  /** Discounted price is not allowed when items are provided. */
  | 'PRICE_OVERRIDE_WITH_ITEMS'
  /** Product not found for tenant. */
  | 'PRODUCT_NOT_FOUND'
  /** Product version currency must match the entity's currency. */
  | 'PRODUCT_VERSION_CURRENCY_MISMATCH'
  /** Product version not found. */
  | 'PRODUCT_VERSION_NOT_FOUND'
  /** Prorate start date must be today or in the past. */
  | 'PRORATE_FROM_DATE_MUST_BE_TODAY_OR_PAST'
  /** Cannot provide a prorate start date without prorate enabled. */
  | 'PRORATE_FROM_DATE_REQUIRES_PRORATE_ENABLED'
  /** Cannot use prorate for percentage discount product. */
  | 'PRORATE_PERCENTAGE_DISCOUNT_PRODUCT'
  /** Cannot use prorate for prepaid product. */
  | 'PRORATE_PREPAID_PRODUCT'
  /** Quantity is not allowed when items are provided. */
  | 'QUANTITY_WITH_ITEMS'
  /** Share configuration should not contain only the current entity. */
  | 'SHARE_CONFIGURATION_OWNER_ONLY'
  /** All accounts sharing a subscription with subscription items must have their billing cycle enabled with identical billing cycle settings. */
  | 'SHARE_USAGE_BILLING_CYCLE_MISALIGNED'
  /** A single request can assign at most ${max} DIDs. */
  | 'TOO_MANY_DIDS_TO_ASSIGN'
  /** FLAT_AMOUNT not supported yet. */
  | 'UNSUPPORTED_FLAT_AMOUNT_SHARES'
  /** When shareType is a ${shareType}, the sum of shares should equal 100. */
  | 'WRONG_TOTAL_SHARES_VALUE'
  /** Billing threshold value must be greater than 0 for recurring product versions. */
  | 'ZERO_BILLING_THRESHOLD_VALUE'
  /** Product versions with an occurrence of 0 are not supported. */
  | 'ZERO_OCCURRENCE_PRODUCT_VERSION'
  /** Number of recurrences must be greater than 0. */
  | 'ZERO_OR_NEGATIVE_RECURRENCE'
  /** Product with a number of recurrence delay of 0 or negative are not supported. */
  | 'ZERO_OR_NEGATIVE_RECURRENCE_DELAY';

/** The input required to assign billing subscriptions. */
export type AssignBillingSubscriptionsMutationInput = {
  /** The billing subscriptions to assign. */
  billingSubscriptions: Array<BillingSubscriptionInput>;
};

/** The input required to assign billing subscription. */
export type BillingSubscriptionInput = {
  /** The subscription's billing thresholds. */
  billingThresholds?: Array<BillingThresholdInput> | null | undefined;
  /** The subscription's bundle ID. */
  bundleId?: string | null | undefined;
  /** The subscription's custom percentage override. */
  customPercent?: CustomPercentInput | null | undefined;
  /** The subscription's custom price. */
  customPrice?: CustomPriceInput | null | undefined;
  /** The subscription's discounted price. */
  discountedPrice?: DiscountedPriceInput | null | undefined;
  /** The subscription's owner ID. */
  entityId: string;
  /** The subscription's internal note. */
  internalNote?: string | null | undefined;
  /** Optional human-set label for the subscription. */
  name?: string | null | undefined;
  /**
   * The subscription's price override in cents.
   * @deprecated Use 'discountedPrice' instead.
   */
  priceOverrideInCents?: number | null | undefined;
  /**
   * The subscription's price override reason.
   * @deprecated Use 'discountedPrice' instead.
   */
  priceOverrideReason?: string | null | undefined;
  /** The subscription's product version ID. */
  productVersionId: string;
  /** The subscription's proration flag. */
  prorate?: boolean | null | undefined;
  /** Custom proration start date. Defaults to today when prorate is true. Requires prorate to be true. */
  prorateFromDate?: string | null | undefined;
  /** The subscription's quantity. */
  quantity?: number | null | undefined;
  /** The subscription's share configuration. */
  shareConfiguration?: ShareConfigurationInput | null | undefined;
  /** The subscription's split among shareholders flag. */
  splitDebitAmongShareholders?: boolean | null | undefined;
  /** The subscription's status. Will default to ACTIVE if not provided. CANCELLED is not allowed. */
  status?: SubscriptionStatus | null | undefined;
  /**
   * The subscription's suspension date and time.
   * @deprecated Provide the SUSPENDED status instead.
   */
  suspendedAt?: string | null | undefined;
};

/** The input required to assign billing threshold. */
export type BillingThresholdInput = {
  /** The threshold's reason. */
  reason: BillingThresholdReason;
  /** The threshold's recovered date and time. */
  recoveredAt?: string | null | undefined;
  /** The threshold's value. Defaults to the product's number of recurrences, or to 0 when the product has none. Must be greater than 0 for recurring product versions, so it is required for a recurring product version without a number of recurrences. */
  valueRemaining?: number | null | undefined;
};

/** The billing threshold reasons. */
export type BillingThresholdReason =
  /** Usage greater than or equal to the threshold. */
  | 'USAGE_GTE';

/** Filter boolean values. */
export type BooleanFilter = {
  /** Boolean value must be the same as the filter. */
  equals?: boolean | null | undefined;
};

/** The different types of contact notifications. */
export type ContactNotificationType =
  /** Billing notifications. */
  | 'BILLING';

/** The input required to assign communication preferences. */
export type CreateAccountCommunicationPreferencesInput = {
  /** Whether the account wants to receive emails. */
  emailMessagingEnabled: boolean;
  /** Required by the live API but hidden from introspection. Added by hand; EN, FR and ES are accepted. */
  languagePreference: Language;
  /** Whether the account wants to receive SMS. */
  smsMessagingEnabled: boolean;
};

/** The createAccount expected error codes. */
export type CreateAccountErrorCode =
  /** The physical address country is not one of the tenant's supported countries. */
  | 'ACCOUNT_COUNTRY_NOT_SUPPORTED'
  /** The internet provider is invalid. */
  | 'ACCOUNT_INVALID_PROVIDER'
  /** The communication preferences were not created. */
  | 'COMMUNICATION_PREFERENCES_NOT_CREATED'
  /** More than one value was provided for the same tag. */
  | 'DUPLICATE_TAG_KEY_NOT_ALLOWED'
  /** The same tag value was provided more than once. */
  | 'DUPLICATE_TAG_VALUES_NOT_ALLOWED'
  /** The geo address was not found. */
  | 'GEO_ADDRESS_NOT_FOUND'
  /** The input validation failed. */
  | 'INPUT_VALIDATION_FAILED'
  /** The mailing address was not created. */
  | 'MAILING_ADDRESS_NOT_CREATED'
  /** The physical address was not created. */
  | 'PHYSICAL_ADDRESS_NOT_CREATED'
  /** One or more tag values were not found. */
  | 'TAG_VALUE_NOT_FOUND'
  /** The unit's address is missing a premise or a thoroughfare. */
  | 'UNIT_ADDRESS_INCOMPLETE'
  /** The unit is already assigned to another account. */
  | 'UNIT_ALREADY_ASSIGNED'
  /** The unit is archived. */
  | 'UNIT_ARCHIVED'
  /** The unit was not found. */
  | 'UNIT_NOT_FOUND';

/** The input required to create an account. */
export type CreateAccountInput = {
  /** The account's communication preferences. */
  communicationPreferences: CreateAccountCommunicationPreferencesInput;
  /** The account's custom fields. The input must conform to the existing custom field definitions. */
  customFields?: unknown;
  /** An existing geo address ID to link to. When provided, the address data is fetched from the geo service. Exactly one of unitId, physicalAddress or geoAddressId must be provided. */
  geoAddressId?: string | null | undefined;
  /** The account's labels. */
  labels?: Array<string> | null | undefined;
  /** The account's mailing address. */
  mailingAddress?: CreateAccountMailingAddressInput | null | undefined;
  /** The account's name. */
  name?: string | null | undefined;
  /** The account's physical address. Exactly one of unitId, physicalAddress or geoAddressId must be provided. */
  physicalAddress?: CreateAccountPhysicalAddressInput | null | undefined;
  /** The account's primary contact. */
  primaryContact: CreateAccountPrimaryContactInput;
  /** The account's status ID. */
  statusId?: string | null | undefined;
  /** The IDs of the tag values to assign to the account, at most one per tag. */
  tags?: Array<string> | null | undefined;
  /** The account's type ID. */
  typeId?: string | null | undefined;
  /** The unit to assign the account to. When provided, the account's physical address is derived from the unit's address and kept in sync with it. Exactly one of unitId, physicalAddress or geoAddressId must be provided. */
  unitId?: string | null | undefined;
};

/** The input required to assign a mailing address. */
export type CreateAccountMailingAddressInput = {
  /** The mailing address three-letter country code. Follows the ISO 3166 alpha-3 standard. Ex: 'USA'. */
  country: string;
  /** The mailing address county. Ex: 'Autauga County'. */
  county?: string | null | undefined;
  /** The mailing address latitude. */
  latitude?: number | null | undefined;
  /** The mailing address line 1. */
  line1: string;
  /** The mailing address line 2/unit number. */
  line2?: string | null | undefined;
  /** The mailing address locality/city. */
  locality: string;
  /** The mailing address longitude. */
  longitude?: number | null | undefined;
  /** The national address identifier (e.g., UPRN for UK addresses). */
  nationalAddressIdentifier?: string | null | undefined;
  /** The mailing address neighborhood. */
  neighborhood?: string | null | undefined;
  /** The mailing address postal code/ZIP code. */
  postalCode: string;
  /** The mailing address premise/civic number. */
  premise?: string | null | undefined;
  /** The mailing address region/state/province. */
  region: string;
  /** The mailing address thoroughfare/street name. */
  thoroughfare?: string | null | undefined;
};

/** The input required to assign a physical address. */
export type CreateAccountPhysicalAddressInput = {
  /** The physical address three-letter country code. Follows the ISO 3166 alpha-3 standard. Ex: 'USA'. */
  country: string;
  /** The physical address county. Ex: 'Autauga County'. */
  county?: string | null | undefined;
  /** The physical address latitude. */
  latitude?: number | null | undefined;
  /** The address line 1. */
  line1: string;
  /** The physical address line 2/unit number. */
  line2?: string | null | undefined;
  /** The physical address locality/city. */
  locality: string;
  /** The physical address longitude. */
  longitude?: number | null | undefined;
  /** The national address identifier (e.g., UPRN for UK addresses). */
  nationalAddressIdentifier?: string | null | undefined;
  /** The physical address neighborhood. */
  neighborhood?: string | null | undefined;
  /** The physical address postal code/ZIP code. */
  postalCode: string;
  /** The physical address premise/civic number. */
  premise: string;
  /** The physical address region/state/province. */
  region: string;
  /** The physical address thoroughfare/street name. */
  thoroughfare: string;
};

/** The input required to create the account's primary contact. */
export type CreateAccountPrimaryContactInput = {
  /** The contact's email address. */
  email: string;
  /** The contact's enabled notification types. Deprecated: this field is ignored and the primary contact is subscribed to all Communication Types. */
  enabledNotificationTypes?: Array<ContactNotificationType> | null | undefined;
  /** The contact's first name. */
  firstName: string;
  /** The contact's home phone number. */
  homePhone?: string | null | undefined;
  /** The contact's last name. */
  lastName: string;
  /** The contact's mobile phone number. */
  mobilePhone?: string | null | undefined;
  /** The contact's role. */
  role?: string | null | undefined;
  /** The contact's work phone number. */
  workPhone?: string | null | undefined;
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

/** The input for a custom percentage override. */
export type CustomPercentInput = {
  /** The custom percentage value (1-100). */
  percent: number;
  /** The reason for the custom percentage override. */
  reason: string;
};

/** The input for a custom price. */
export type CustomPriceInput = {
  /** The custom price amount, in the smallest currency unit. */
  priceInCents: number;
  /** The reason for the custom price. */
  reason: string;
};

/** The deleteNote mutation's expected error codes. */
export type DeleteNoteErrorCode =
  /** The note has already been deleted. */
  | 'NOTE_ALREADY_DELETED'
  /** The note could not be found. */
  | 'NOTE_NOT_FOUND'
  /** Only the note creator can delete note. */
  | 'NOT_NOTE_CREATOR';

/** The input for a discounted price. */
export type DiscountedPriceInput = {
  /** The discounted price amount, in the smallest currency unit. Must be zero or more. */
  priceInCents: number;
  /** The reason for the discounted price. */
  reason: string;
};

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

/** Hidden from introspection. Values seen accepted by the live API. */
export type Language =
  | 'EN'
  | 'ES'
  | 'FR';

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

/** The input required to assign share configuration. */
export type ShareConfigurationInput = {
  /** The share configuration's share type. */
  shareType: ShareType;
  /** The share configuration's shares. */
  shares: Array<ShareInput>;
};

/** The input required to assign share. */
export type ShareInput = {
  /** The share's payer ID. */
  payerId: string;
  /** The share's value. */
  value: number;
};

/** The share types. */
export type ShareType =
  /** Percentage amount. */
  | 'PERCENTAGE';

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

export type AssignBillingSubscriptionsMutationVariables = Exact<{
  input: AssignBillingSubscriptionsMutationInput;
}>;


export type AssignBillingSubscriptionsMutation = { assignBillingSubscriptions: { billingSubscriptions: Array<{ id: string, name: string | null, status: SubscriptionStatus, assignedAt: string, activatedAt: string | null }> | null, errors: Array<{ code: AssignBillingSubscriptionsErrorCode, message: string }> | null } };

export type CreateAccountMutationVariables = Exact<{
  input: CreateAccountInput;
}>;


export type CreateAccountMutation = { createAccount: { account: { id: string, readableId: number } | null, errors: Array<{ code: CreateAccountErrorCode, message: string }> | null } };

export type CreateIncidentMutationVariables = Exact<{
  input: CreateIncidentInput;
}>;


export type CreateIncidentMutation = { createIncident: { incident: { id: string } | null, errors: Array<{ code: IncidentValidationErrorCode, message: string }> | null } };

export type CreateNoteMutationVariables = Exact<{
  input: CreateNoteInput;
}>;


export type CreateNoteMutation = { createNote: { note: { id: string, content: string, createdAt: string } | null } };

export type DeleteNoteMutationVariables = Exact<{
  noteId: string;
}>;


export type DeleteNoteMutation = { deleteNote: { note: { id: string } | null, errors: Array<{ code: DeleteNoteErrorCode, message: string }> | null } };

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


export type ListIncidentsQuery = { incidents: { nodes: Array<{ id: string, readableId: number, name: string, status: IncidentStatus, severity: IncidentSeverity, startedAt: string, resolvedAt: string | null, estimatedResolvedAt: string | null, impactedAccounts: { totalCount: number } }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } };

export type SeedCandidateAccountsQueryVariables = Exact<{
  first: number;
  after?: string | null | undefined;
  subscriptionsFirst: number;
}>;


export type SeedCandidateAccountsQuery = { accounts: { nodes: Array<{ id: string, readableId: number, displayName: string, communicationPreferences: { smsMessagingEnabled: boolean, emailMessagingEnabled: boolean }, billingSettings: { billingPeriodDay: number | null }, billingSubscriptions: { nodes: Array<{ status: SubscriptionStatus, activatedAt: string | null, productVersion: { paymentStrategy: PaymentStrategy, currency: Currency, product: { name: string, type: ProductType, productCategory: { type: ProductCategoryType } } } }>, pageInfo: { hasNextPage: boolean } } }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } };

export type SeedCustomerAccountsQueryVariables = Exact<{
  first: number;
  after?: string | null | undefined;
  emailPrefix: string;
  subscriptionsFirst: number;
}>;


export type SeedCustomerAccountsQuery = { accounts: { nodes: Array<{ id: string, name: string | null, billingSubscriptions: { nodes: Array<{ id: string, name: string | null, status: SubscriptionStatus, assignedAt: string, activatedAt: string | null }>, pageInfo: { hasNextPage: boolean } } }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } };

export type SeedProductVersionsQueryVariables = Exact<{
  first: number;
  after?: string | null | undefined;
}>;


export type SeedProductVersionsQuery = { productVersions: { nodes: Array<{ id: string, isPrimary: boolean, price: number, percentage: number | null, paymentStrategy: PaymentStrategy, product: { name: string, type: ProductType, isArchived: boolean, numberOfRecurrences: number | null, productCategory: { type: ProductCategoryType } } }>, pageInfo: { hasNextPage: boolean, endCursor: string | null } } };

export type UpdateIncidentMutationVariables = Exact<{
  input: UpdateIncidentInput;
}>;


export type UpdateIncidentMutation = { updateIncident: { incident: { id: string } | null, errors: Array<{ code: IncidentValidationErrorCode, message: string }> | null } };


export const AccountForCreditDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"AccountForCredit"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GlobalID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"account"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"displayName"}},{"kind":"Field","name":{"kind":"Name","value":"communicationPreferences"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"smsMessagingEnabled"}},{"kind":"Field","name":{"kind":"Name","value":"emailMessagingEnabled"}}]}},{"kind":"Field","name":{"kind":"Name","value":"primaryContact"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"email"}},{"kind":"Field","name":{"kind":"Name","value":"mobilePhone"}},{"kind":"Field","name":{"kind":"Name","value":"communicationTypeSubscriptions"}}]}},{"kind":"Field","name":{"kind":"Name","value":"billingSettings"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"billingCycleEnabled"}},{"kind":"Field","name":{"kind":"Name","value":"billingPeriodDay"}},{"kind":"Field","name":{"kind":"Name","value":"invoiceDay"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}}]}},{"kind":"Field","name":{"kind":"Name","value":"billingSubscriptions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"quantity"}},{"kind":"Field","name":{"kind":"Name","value":"assignedAt"}},{"kind":"Field","name":{"kind":"Name","value":"activatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"suspendedAt"}},{"kind":"Field","name":{"kind":"Name","value":"unassignedAt"}},{"kind":"Field","name":{"kind":"Name","value":"customPrice"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"priceInCents"}},{"kind":"Field","name":{"kind":"Name","value":"reason"}}]}},{"kind":"Field","name":{"kind":"Name","value":"discountedPrice"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"priceInCents"}},{"kind":"Field","name":{"kind":"Name","value":"reason"}}]}},{"kind":"Field","name":{"kind":"Name","value":"customPercent"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"percent"}},{"kind":"Field","name":{"kind":"Name","value":"reason"}}]}},{"kind":"Field","name":{"kind":"Name","value":"productVersion"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"price"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"paymentStrategy"}},{"kind":"Field","name":{"kind":"Name","value":"usageType"}},{"kind":"Field","name":{"kind":"Name","value":"percentage"}},{"kind":"Field","name":{"kind":"Name","value":"percentageApplicationType"}},{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"numberOfRecurrences"}},{"kind":"Field","name":{"kind":"Name","value":"productCategory"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]}}]} as unknown as DocumentNode<AccountForCreditQuery, AccountForCreditQueryVariables>;
export const AccountNotesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"AccountNotes"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GlobalID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"account"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"notes"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"isDeleted"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"equals"},"value":{"kind":"BooleanValue","value":false}}]}},{"kind":"ObjectField","name":{"kind":"Name","value":"isReply"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"equals"},"value":{"kind":"BooleanValue","value":false}}]}}]}},{"kind":"Argument","name":{"kind":"Name","value":"orderBy"},"value":{"kind":"ListValue","values":[{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"field"},"value":{"kind":"EnumValue","value":"CREATED_AT"}},{"kind":"ObjectField","name":{"kind":"Name","value":"direction"},"value":{"kind":"EnumValue","value":"DESC"}}]}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"content"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]}}]} as unknown as DocumentNode<AccountNotesQuery, AccountNotesQueryVariables>;
export const AddImpactedAccountsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AddImpactedAccounts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AddImpactedAccountsToIncidentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"addImpactedAccountsToIncident"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"numberOfNewlyAddedAccounts"}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<AddImpactedAccountsMutation, AddImpactedAccountsMutationVariables>;
export const AssignBillingSubscriptionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"AssignBillingSubscriptions"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"AssignBillingSubscriptionsMutationInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"assignBillingSubscriptions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"billingSubscriptions"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"assignedAt"}},{"kind":"Field","name":{"kind":"Name","value":"activatedAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<AssignBillingSubscriptionsMutation, AssignBillingSubscriptionsMutationVariables>;
export const CreateAccountDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateAccount"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateAccountInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createAccount"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"account"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}}]}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<CreateAccountMutation, CreateAccountMutationVariables>;
export const CreateIncidentDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateIncident"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateIncidentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createIncident"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"incident"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<CreateIncidentMutation, CreateIncidentMutationVariables>;
export const CreateNoteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CreateNote"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CreateNoteInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"createNote"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"note"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"content"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}}]}}]}}]}}]} as unknown as DocumentNode<CreateNoteMutation, CreateNoteMutationVariables>;
export const DeleteNoteDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DeleteNote"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"noteId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GlobalID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"deleteNote"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"noteId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"noteId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"note"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<DeleteNoteMutation, DeleteNoteMutationVariables>;
export const IncidentWithImpactedAccountsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"IncidentWithImpactedAccounts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"GlobalID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"incident"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"severity"}},{"kind":"Field","name":{"kind":"Name","value":"startedAt"}},{"kind":"Field","name":{"kind":"Name","value":"resolvedAt"}},{"kind":"Field","name":{"kind":"Name","value":"estimatedResolvedAt"}},{"kind":"Field","name":{"kind":"Name","value":"impactedAccounts"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"addition"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"account"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"displayName"}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]}}]} as unknown as DocumentNode<IncidentWithImpactedAccountsQuery, IncidentWithImpactedAccountsQueryVariables>;
export const ListIncidentsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ListIncidents"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"filters"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"IncidentFilter"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"incidents"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"filters"},"value":{"kind":"Variable","name":{"kind":"Name","value":"filters"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"severity"}},{"kind":"Field","name":{"kind":"Name","value":"startedAt"}},{"kind":"Field","name":{"kind":"Name","value":"resolvedAt"}},{"kind":"Field","name":{"kind":"Name","value":"impactedAccounts"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"totalCount"}}]}},{"kind":"Field","name":{"kind":"Name","value":"estimatedResolvedAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]} as unknown as DocumentNode<ListIncidentsQuery, ListIncidentsQueryVariables>;
export const SeedCandidateAccountsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"SeedCandidateAccounts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"subscriptionsFirst"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"accounts"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"readableId"}},{"kind":"Field","name":{"kind":"Name","value":"displayName"}},{"kind":"Field","name":{"kind":"Name","value":"communicationPreferences"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"smsMessagingEnabled"}},{"kind":"Field","name":{"kind":"Name","value":"emailMessagingEnabled"}}]}},{"kind":"Field","name":{"kind":"Name","value":"billingSettings"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"billingPeriodDay"}}]}},{"kind":"Field","name":{"kind":"Name","value":"billingSubscriptions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"subscriptionsFirst"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"activatedAt"}},{"kind":"Field","name":{"kind":"Name","value":"productVersion"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"paymentStrategy"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"productCategory"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"type"}}]}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]} as unknown as DocumentNode<SeedCandidateAccountsQuery, SeedCandidateAccountsQueryVariables>;
export const SeedCustomerAccountsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"SeedCustomerAccounts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"emailPrefix"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"subscriptionsFirst"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"accounts"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"contacts"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"some"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"email"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"startsWith"},"value":{"kind":"Variable","name":{"kind":"Name","value":"emailPrefix"}}}]}}]}}]}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"billingSubscriptions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"subscriptionsFirst"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"assignedAt"}},{"kind":"Field","name":{"kind":"Name","value":"activatedAt"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]} as unknown as DocumentNode<SeedCustomerAccountsQuery, SeedCustomerAccountsQueryVariables>;
export const SeedProductVersionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"SeedProductVersions"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"productVersions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"filter"},"value":{"kind":"ObjectValue","fields":[{"kind":"ObjectField","name":{"kind":"Name","value":"isArchivedIncluded"},"value":{"kind":"BooleanValue","value":false}}]}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"isPrimary"}},{"kind":"Field","name":{"kind":"Name","value":"price"}},{"kind":"Field","name":{"kind":"Name","value":"percentage"}},{"kind":"Field","name":{"kind":"Name","value":"paymentStrategy"}},{"kind":"Field","name":{"kind":"Name","value":"product"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"name"}},{"kind":"Field","name":{"kind":"Name","value":"type"}},{"kind":"Field","name":{"kind":"Name","value":"isArchived"}},{"kind":"Field","name":{"kind":"Name","value":"numberOfRecurrences"}},{"kind":"Field","name":{"kind":"Name","value":"productCategory"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"type"}}]}}]}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}},{"kind":"Field","name":{"kind":"Name","value":"endCursor"}}]}}]}}]}}]} as unknown as DocumentNode<SeedProductVersionsQuery, SeedProductVersionsQueryVariables>;
export const UpdateIncidentDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"UpdateIncident"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UpdateIncidentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"updateIncident"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"incident"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}}]}},{"kind":"Field","name":{"kind":"Name","value":"errors"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"code"}},{"kind":"Field","name":{"kind":"Name","value":"message"}}]}}]}}]}}]} as unknown as DocumentNode<UpdateIncidentMutation, UpdateIncidentMutationVariables>;