// types/auth.ts - VERSÃO COMPLETA ATUALIZADA
export interface AuthUser {
  userId: string;
  email: string;
  tenantId: string;
  permissions: string[];
  name?: string;
  avatarUrl?: string;
}

export interface TenantAccess {
  tenantId: string;
  tenantName: string;
  isDefaultLogin: boolean;
  permissions: string[];
}

export interface UserTenantAccessesResponse {
  currentTenantId: string;
  accessibleTenants: TenantAccess[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  issuedAt: string;
  name: string;
  expiresIn: number;
  user?: {
    name?: string;
    email?: string;
    avatarUrl?: string;
  };
}

export interface AuthenticatedSessionResponse extends LoginResponse {
  userId: string;
}

export interface RegisterUserRequest {
  email: string;
  password: string;
  name?: string;
  company: string;
  language?: string;
  selectedPlanCode?: string;
  billingCycle?: string;
  quantity: number;
  discount?: number;
  /** IANA time zone of the first hotel created with the account. */
  timeZone?: string;
}

// Matches the backend's ApiResponse<Result> envelope for POST /auth/register.
// The inner `data` is a plain Result (success/errorCode/message/statusCode) -
// the backend does not return userId/email/createdAt on registration.
export interface RegisterUserResponse {
  success: boolean;
  data: {
    success: boolean;
    errorCode?: string | null;
    message?: string | null;
    statusCode?: number | null;
  };
  errors?: string[] | null;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export type RefreshTokenResponse = AuthenticatedSessionResponse;

export interface SwitchTenantRequest {
  tenantId: string;
}

export type SwitchTenantResponse = AuthenticatedSessionResponse;

export interface ValidateTokenResponse {
  isValid: boolean;
  expiresIn?: number;
}
