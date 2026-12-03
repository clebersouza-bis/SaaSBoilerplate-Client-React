export type BillingSubscriptionStatus =
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'trialing'
  | 'unpaid'
  | 'paused'
  | string;

export interface CreateCheckoutSessionRequest {
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  quantity?: number;
}

export interface CheckoutSessionResponse {
  url: string;
  sessionId: string;
}

export interface StartOnboardingCheckoutRequest {
  planCode?: string | null;
  billingCycle?: string | null;
  successUrl: string;
  cancelUrl: string;
  quantity?: number;
}

export interface BillingOnboardingStatus {
  requiresCheckout: boolean;
  selectedPlanCode: string | null;
  selectedBillingCycle: string | null;
  recommendedPriceId: string | null;
  quantity: number;
  subscriptionOwnerEmail: string | null;
  requiresSubscriptionOwnerEmailConfirmation: boolean;
  allowedActions: string[];
}

export interface CreatePortalSessionRequest {
  returnUrl: string;
}

export interface PortalSessionResponse {
  url: string;
}

export interface BillingHistoryItem {
  source: string;
  occurredAtUtc: string;
  title: string;
  description: string | null;
  amountCents: number | null;
  currency: string | null;
  status: string;
  referenceId: string;
}

export interface SubscriptionSnapshot {
  tenantId: string;
  status: BillingSubscriptionStatus;
  priceId: string;
  productId: string;
  quantity: number;
  currentPeriodEndUtc: string;
  gracePeriodEndsUtc: string | null;
  isBlocked: boolean;
  hasAccess: boolean;
}

export interface ChangePlanRequest {
  targetPriceId: string;
  effectiveMode: string;
  notes?: string | null;
}

export interface ChangePlanResponse {
  changeRequestId: string;
  stripeSubscriptionId: string;
  previousPriceId: string;
  newPriceId: string;
  changeType: string;
  effectiveMode: string;
  prorationBehavior: string;
  status: string;
}

export interface FeatureAccess {
  featureCode: string;
  enabled: boolean;
  limit: number | null;
  value: string | null;
}

export interface CancelSubscriptionRequest {
  reason?: string | null;
}

export interface PauseSubscriptionRequest {
  reason?: string | null;
}

export interface BillingActionResponse {
  stripeSubscriptionId: string;
  action: string;
  status: string;
  effectiveAtUtc: string | null;
  message: string | null;
}

export interface SubscriptionLifecycle {
  stripeSubscriptionId: string;
  status: BillingSubscriptionStatus;
  isBlocked: boolean;
  canCancel: boolean;
  canResume: boolean;
  canPause: boolean;
  canUnpause: boolean;
  canReactivate: boolean;
  currentPeriodEndUtc: string;
  cancelAtUtc: string | null;
  gracePeriodEndsUtc: string | null;
}

// ------------------------------------------------------------------ per-hotel plans

export type RoomOverageMode = 'AutoExpand' | 'Block';

export interface PropertyBilling {
  propertyId: string;
  propertyName: string;
  propertyActive: boolean;
  planCode: string;
  planName: string;
  unitAmountCents: number;
  currency: string;
  contractedRooms: number;
  activeRooms: number;
  billedRooms: number;
  estimatedAmountCents: number;
  pendingPlanCode: string | null;
  pendingPlanName: string | null;
  pendingEffectiveAtUtc: string | null;
  lastSyncedAtUtc: string | null;
}

export interface PropertyBillingOverview {
  billingCycle: 'monthly' | 'yearly' | string;
  currency: string;
  roomOverageMode: RoomOverageMode | string;
  hasProviderSubscription: boolean;
  syncPending: boolean;
  totalBilledRooms: number;
  estimatedTotalCents: number;
  properties: PropertyBilling[];
}

export interface BillingPlanOption {
  planCode: string;
  planName: string;
  unitAmountCents: number;
  currency: string;
  billingCycle: string;
}

export type PlanEffectiveMode = 'immediate' | 'next_cycle';

export interface ChangePropertyPlanRequest {
  planCode: string;
  effectiveMode?: PlanEffectiveMode | null;
  notes?: string | null;
}

export interface PropertyPlanChangeResult {
  propertyId: string;
  fromPlanCode: string;
  toPlanCode: string;
  changeType: 'upgrade' | 'downgrade' | string;
  effectiveMode: PlanEffectiveMode | string;
  effectiveAtUtc: string;
}
