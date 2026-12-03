import { AxiosError } from 'axios';
import api from '@/lib/api/client';
import type {
  BillingActionResponse,
  BillingPlanOption,
  ChangePropertyPlanRequest,
  PropertyBillingOverview,
  PropertyPlanChangeResult,
  BillingHistoryItem,
  BillingOnboardingStatus,
  CancelSubscriptionRequest,
  ChangePlanRequest,
  ChangePlanResponse,
  CheckoutSessionResponse,
  CreateCheckoutSessionRequest,
  CreatePortalSessionRequest,
  FeatureAccess,
  PauseSubscriptionRequest,
  PortalSessionResponse,
  StartOnboardingCheckoutRequest,
  SubscriptionLifecycle,
  SubscriptionSnapshot,
} from './types';

// Per-hotel endpoints answer with the ApiResponse envelope ({ success, data }).
interface Envelope<T> {
  success: boolean;
  data: T;
}

export const billingApi = {
  getOnboardingStatus: async (): Promise<BillingOnboardingStatus> => {
    const { data } = await api.get<BillingOnboardingStatus>('/billing/onboarding-status');
    return data;
  },

  getSubscription: async (): Promise<SubscriptionSnapshot | null> => {
    try {
      const { data } = await api.get<SubscriptionSnapshot>('/billing/subscription');
      return data;
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 404) {
        return null;
      }

      throw error;
    }
  },

  getLifecycle: async (): Promise<SubscriptionLifecycle> => {
    const { data } = await api.get<SubscriptionLifecycle>('/billing/lifecycle');
    return data;
  },

  getLifecycleOrNull: async (): Promise<SubscriptionLifecycle | null> => {
    try {
      return await billingApi.getLifecycle();
    } catch (error) {
      if (error instanceof AxiosError && error.response?.status === 404) {
        return null;
      }

      throw error;
    }
  },

  getHistory: async (take = 50): Promise<BillingHistoryItem[]> => {
    const { data } = await api.get<BillingHistoryItem[]>('/billing/history', {
      params: { take },
    });
    return data;
  },

  createCheckoutSession: async (
    payload: CreateCheckoutSessionRequest,
  ): Promise<CheckoutSessionResponse> => {
    const { data } = await api.post<CheckoutSessionResponse>('/billing/checkout-session', payload, {
      skipErrorToast: true,
    });
    return data;
  },

  startOnboardingCheckout: async (
    payload: StartOnboardingCheckoutRequest,
  ): Promise<CheckoutSessionResponse> => {
    const { data } = await api.post<CheckoutSessionResponse>('/billing/onboarding-checkout', payload, {
      skipErrorToast: true,
    });
    return data;
  },

  createPortalSession: async (
    payload: CreatePortalSessionRequest,
  ): Promise<PortalSessionResponse> => {
    const { data } = await api.post<PortalSessionResponse>('/billing/portal-session', payload);
    return data;
  },

  changePlan: async (payload: ChangePlanRequest): Promise<ChangePlanResponse> => {
    const { data } = await api.post<ChangePlanResponse>('/billing/change-plan', payload);
    return data;
  },

  cancel: async (payload: CancelSubscriptionRequest): Promise<BillingActionResponse> => {
    const { data } = await api.post<BillingActionResponse>('/billing/cancel', payload);
    return data;
  },

  resume: async (): Promise<BillingActionResponse> => {
    const { data } = await api.post<BillingActionResponse>('/billing/resume');
    return data;
  },

  pause: async (payload: PauseSubscriptionRequest): Promise<BillingActionResponse> => {
    const { data } = await api.post<BillingActionResponse>('/billing/pause', payload);
    return data;
  },

  unpause: async (): Promise<BillingActionResponse> => {
    const { data } = await api.post<BillingActionResponse>('/billing/unpause');
    return data;
  },

  reactivate: async (): Promise<BillingActionResponse> => {
    const { data } = await api.post<BillingActionResponse>('/billing/reactivate');
    return data;
  },

  getFeatureAccess: async (featureCode: string, propertyId?: string): Promise<FeatureAccess> => {
    const { data } = await api.get<FeatureAccess>(`/billing/features/${featureCode}`, {
      params: propertyId ? { propertyId } : undefined,
    });
    return data;
  },

  getPropertyBilling: async (): Promise<PropertyBillingOverview> => {
    const { data } = await api.get<Envelope<PropertyBillingOverview>>('/billing/properties');
    return data.data;
  },

  getPlanOptions: async (): Promise<BillingPlanOption[]> => {
    const { data } = await api.get<Envelope<BillingPlanOption[]>>('/billing/properties/plan-options');
    return data.data ?? [];
  },

  changePropertyPlan: async (
    propertyId: string,
    payload: ChangePropertyPlanRequest,
  ): Promise<PropertyPlanChangeResult[]> => {
    const { data } = await api.put<Envelope<PropertyPlanChangeResult[]>>(`/billing/properties/${propertyId}/plan`, payload);
    return data.data ?? [];
  },

  setContractedRooms: async (propertyId: string, rooms: number): Promise<void> => {
    await api.put(`/billing/properties/${propertyId}/contracted-rooms`, { rooms });
  },
};
