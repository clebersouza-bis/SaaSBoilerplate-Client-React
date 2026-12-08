import axios from 'axios';
import api from '@/lib/api/client';
import type {
  LoginResponse,
  RefreshTokenResponse,
  RegisterUserRequest,
  RegisterUserResponse,
  SwitchTenantResponse,
  UserTenantAccessesResponse,
} from '@/types/auth';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface VerifyEmailResponse {
  success: boolean;
  message: string;
  email?: string;
}

export interface ResendVerificationRequest {
  email: string;
  language?: string;
}

function logApiError(context: string, error: unknown): void {
  const message = axios.isAxiosError(error) ? error.message : String(error);
  console.error(`[Auth API] ${context}:`, message);
}

const validationCache: {
  promise: Promise<boolean> | null;
  timestamp: number;
} = { promise: null, timestamp: 0 };

const CACHE_DURATION = 30000;

export async function login(data: LoginRequest): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>('/auth/login', data, {
    skipAuth: true,
  });
  return response.data;
}

export async function refreshToken(): Promise<RefreshTokenResponse> {
  const response = await api.post<RefreshTokenResponse>('/auth/refresh', {}, {
    skipAuth: true,
  });
  return response.data;
}

export async function validateToken(): Promise<boolean> {
  const now = Date.now();

  if (validationCache.promise && now - validationCache.timestamp < CACHE_DURATION) {
    return validationCache.promise;
  }

  validationCache.promise = (async () => {
    try {
      const response = await api.post<boolean>('/auth/validate', {}, {
        skipAuth: false,
        skipErrorToast: true,
        skipPermissionErrorModal: true,
      });
      return response.data;
    } catch (error) {
      logApiError('Validation request failed', error);
      return false;
    }
  })();

  validationCache.timestamp = now;

  return validationCache.promise;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout', {});
}

export async function switchTenant(tenantId: string): Promise<SwitchTenantResponse> {
  const response = await api.post<SwitchTenantResponse>(
    '/auth/switch-tenant',
    { tenantId }
  );
  return response.data;
}

export async function getUserTenantAccesses(): Promise<UserTenantAccessesResponse> {
  const response = await api.get<UserTenantAccessesResponse>('/users/me/tenant-accesses');
  return response.data;
}

export const register = async (data: RegisterUserRequest): Promise<RegisterUserResponse> => {
  try {
    const response = await api.post<RegisterUserResponse>('/auth/register', {
      email: data.email,
      password: data.password,
      name: data.name || null,
      company: data.company,
      language: data.language,
      selectedPlanCode: data.selectedPlanCode,
      billingCycle: data.billingCycle,
      quantity: data.quantity,
      discount: data.discount,
      timeZone: data.timeZone,
    });

    return response.data;
  } catch (error) {
    logApiError('Register API error', error);
    throw error;
  }
};

export const forgotPassword = async (email: string, language: string): Promise<{ message: string }> => {
  try {
    const response = await api.post<{ message: string }>('/auth/forgot-password', { email, language });
    return response.data;
  } catch (error) {
    logApiError('Forgot password API error', error);
    throw error;
  }
};

export const resetPassword = async (token: string, newPassword: string): Promise<{ message: string }> => {
  try {
    const response = await api.post<{ message: string }>('/auth/reset-password', {
      token,
      newPassword,
    });
    return response.data;
  } catch (error) {
    logApiError('Reset password API error', error);
    throw error;
  }
};

export const verifyEmail = async (token: string): Promise<VerifyEmailResponse> => {
  try {
    const response = await api.post<VerifyEmailResponse>('/auth/verify-email', {
      token
    });
    return response.data;
  } catch (error) {
    logApiError('Verify email error', error);
    throw error;
  }
};

export const resendVerificationEmail = async (email: string, language?: string): Promise<{ success: boolean; message: string }> => {
  try {
    const response = await api.post('/auth/resend-verification', {
      email,
      language,
    });
    return response.data;
  } catch (error) {
    logApiError('Resend verification error', error);
    throw error;
  }
};
