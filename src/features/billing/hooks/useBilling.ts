import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { billingApi } from '@/features/billing/api/billing.api';
import type {
  BillingActionResponse,
  CancelSubscriptionRequest,
  ChangePlanRequest,
  ChangePropertyPlanRequest,
  CreateCheckoutSessionRequest,
  CreatePortalSessionRequest,
  PauseSubscriptionRequest,
  StartOnboardingCheckoutRequest,
} from '@/features/billing/api/types';

export const BILLING_QUERY_KEYS = {
  all: ['billing'] as const,
  onboardingStatus: ['billing', 'onboarding-status'] as const,
  subscription: ['billing', 'subscription'] as const,
  lifecycle: ['billing', 'lifecycle'] as const,
  history: ['billing', 'history'] as const,
  featureAccess: (featureCode: string) => ['billing', 'feature-access', featureCode] as const,
  properties: ['billing', 'properties'] as const,
  planOptions: ['billing', 'plan-options'] as const,
};

function useInvalidateBillingQueries() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.onboardingStatus }),
      queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.subscription }),
      queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.lifecycle }),
      queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.history }),
      queryClient.invalidateQueries({ queryKey: BILLING_QUERY_KEYS.properties }),
    ]);
}

export function useBillingOnboardingStatus() {
  return useQuery({
    queryKey: BILLING_QUERY_KEYS.onboardingStatus,
    queryFn: billingApi.getOnboardingStatus,
    retry: 1,
  });
}

export function useBillingSubscription() {
  return useQuery({
    queryKey: BILLING_QUERY_KEYS.subscription,
    queryFn: billingApi.getSubscription,
    retry: (failureCount, error) => {
      if (error instanceof AxiosError && (error.response?.status === 402 || error.response?.status === 404)) {
        return false;
      }

      return failureCount < 1;
    },
  });
}

export function useBillingLifecycle() {
  return useQuery({
    queryKey: BILLING_QUERY_KEYS.lifecycle,
    queryFn: billingApi.getLifecycleOrNull,
    retry: (failureCount, error) => {
      if (error instanceof AxiosError && (error.response?.status === 402 || error.response?.status === 404)) {
        return false;
      }

      return failureCount < 1;
    },
  });
}

export function useBillingHistory(take = 50) {
  return useQuery({
    queryKey: [...BILLING_QUERY_KEYS.history, take],
    queryFn: () => billingApi.getHistory(take),
    retry: 1,
  });
}

export function useFeatureAccess(featureCode: string) {
  return useQuery({
    queryKey: BILLING_QUERY_KEYS.featureAccess(featureCode),
    queryFn: () => billingApi.getFeatureAccess(featureCode),
    enabled: Boolean(featureCode),
    retry: (failureCount, error) => {
      if (error instanceof AxiosError && error.response?.status === 402) {
        return false;
      }

      return failureCount < 2;
    },
  });
}

export function useCreateCheckoutSession() {
  return useMutation({
    mutationFn: (payload: CreateCheckoutSessionRequest) => billingApi.createCheckoutSession(payload),
  });
}

export function useStartOnboardingCheckout() {
  return useMutation({
    mutationFn: (payload: StartOnboardingCheckoutRequest) => billingApi.startOnboardingCheckout(payload),
  });
}

export function useCreatePortalSession() {
  return useMutation({
    mutationFn: (payload: CreatePortalSessionRequest) => billingApi.createPortalSession(payload),
  });
}

export function useChangePlan() {
  const invalidateBillingQueries = useInvalidateBillingQueries();

  return useMutation({
    mutationFn: (payload: ChangePlanRequest) => billingApi.changePlan(payload),
    onSuccess: invalidateBillingQueries,
  });
}

function useBillingActionMutation<TVariables>(
  mutationFn: (payload: TVariables) => Promise<BillingActionResponse>,
) {
  const invalidateBillingQueries = useInvalidateBillingQueries();

  return useMutation({
    mutationFn,
    onSuccess: invalidateBillingQueries,
  });
}

export function useCancelSubscription() {
  return useBillingActionMutation((payload: CancelSubscriptionRequest) => billingApi.cancel(payload));
}

export function useResumeSubscription() {
  return useBillingActionMutation(() => billingApi.resume());
}

export function usePauseSubscription() {
  return useBillingActionMutation((payload: PauseSubscriptionRequest) => billingApi.pause(payload));
}

export function useUnpauseSubscription() {
  return useBillingActionMutation(() => billingApi.unpause());
}

export function useReactivateSubscription() {
  return useBillingActionMutation(() => billingApi.reactivate());
}

// ------------------------------------------------------------------ per-hotel plans

export function usePropertyBilling(enabled = true) {
  return useQuery({
    queryKey: BILLING_QUERY_KEYS.properties,
    queryFn: billingApi.getPropertyBilling,
    enabled,
    retry: (failureCount, error) => {
      if (error instanceof AxiosError && (error.response?.status === 402 || error.response?.status === 404)) {
        return false;
      }

      return failureCount < 1;
    },
    // Billed rooms are reconciled in the background; refresh while a sync is pending.
    refetchInterval: (query) => (query.state.data?.syncPending ? 5000 : false),
  });
}

export function useBillingPlanOptions(enabled = true) {
  return useQuery({
    queryKey: BILLING_QUERY_KEYS.planOptions,
    queryFn: billingApi.getPlanOptions,
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useChangePropertyPlan() {
  const invalidateBillingQueries = useInvalidateBillingQueries();

  return useMutation({
    mutationFn: ({ propertyId, payload }: { propertyId: string; payload: ChangePropertyPlanRequest }) =>
      billingApi.changePropertyPlan(propertyId, payload),
    onSuccess: invalidateBillingQueries,
  });
}

export function useSetContractedRooms() {
  const invalidateBillingQueries = useInvalidateBillingQueries();

  return useMutation({
    mutationFn: ({ propertyId, rooms }: { propertyId: string; rooms: number }) =>
      billingApi.setContractedRooms(propertyId, rooms),
    onSuccess: invalidateBillingQueries,
  });
}
