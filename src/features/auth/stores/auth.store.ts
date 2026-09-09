import { create } from 'zustand';
import { jwtDecode } from 'jwt-decode';
import {
  refreshToken as apiRefresh,
  logout as apiLogout,
  getUserTenantAccesses,
  switchTenant as apiSwitchTenant
} from '../api/auth.api';
import type { AuthUser, TenantAccess, UserTenantAccessesResponse } from '@/types/auth';
import { registerRefreshTokenHandler, setAuthToken } from '@/lib/api/auth-session';

const MS_ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const MS_EMAIL_CLAIM = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress';

interface DecodedAuthToken {
  sub?: string;
  email?: string;
  tenantId?: string;
  permissions?: string[] | string;
  permission?: string[] | string;
  exp?: number;
  iat?: number;
  [MS_ROLE_CLAIM]?: string[] | string;
  [MS_EMAIL_CLAIM]?: string;
}

function extractPermissionsFromToken(decoded: DecodedAuthToken): string[] {
  if (Array.isArray(decoded.permissions)) {
    return decoded.permissions;
  }
  if (typeof decoded.permissions === 'string') {
    return [decoded.permissions];
  }
  if (decoded.permission) {
    return Array.isArray(decoded.permission) ? decoded.permission : [decoded.permission];
  }
  const roles = decoded[MS_ROLE_CLAIM];
  if (roles) {
    return Array.isArray(roles) ? roles : [roles];
  }
  return [];
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  tenantAccesses: TenantAccess[];
  currentTenantId: string | null;
  name: string | null;

  login: (data: { token: string; userId?: string; name: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
  switchTenant: (tenantId: string) => Promise<boolean>;
  validateToken: () => Promise<boolean>;
  setLoading: (loading: boolean) => void;
  setTenantAccesses: (accesses: TenantAccess[]) => void;
  loadTenantAccesses: () => Promise<UserTenantAccessesResponse>;
  setToken: (token: string) => void;
  clearAuth: () => void;
}

// Deduplicates concurrent refreshToken() calls (e.g. several parallel 401s) so only
// one /auth/refresh request is in flight at a time; a rotated refresh cookie would
// otherwise make the 2nd+ concurrent call fail and force a spurious logout.
let refreshInFlight: Promise<boolean> | null = null;

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  isAuthenticated: false,
  tenantAccesses: [],
  currentTenantId: null,
  name: null,

  login: async (data) => {
    try {
      const decoded = jwtDecode<DecodedAuthToken>(data.token);
      const permissions = extractPermissionsFromToken(decoded);

      const user: AuthUser = {
        userId: data.userId || decoded.sub || '',
        email: decoded.email || decoded[MS_EMAIL_CLAIM] || decoded.sub || '',
        tenantId: decoded.tenantId || '',
        name: data.name,
        permissions,
      };

      set({
        user,
        token: data.token,
        isAuthenticated: true,
        currentTenantId: user.tenantId,
        isLoading: false,
      });

      setAuthToken(data.token);
    } catch (error) {
      console.error('[AuthStore] Login error:', toErrorMessage(error));
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.warn('[AuthStore] Backend logout error:', toErrorMessage(error));
    }

    get().clearAuth();
  },

  refreshToken: (): Promise<boolean> => {
    if (refreshInFlight) {
      return refreshInFlight;
    }

    refreshInFlight = (async () => {
      set({ isLoading: true });

      try {
        const result = await apiRefresh();

        if (!result?.token) {
          set({ isLoading: false });
          return false;
        }

        const decoded = jwtDecode<DecodedAuthToken>(result.token);
        const permissions = extractPermissionsFromToken(decoded);

        const user: AuthUser = {
          userId: result.userId || decoded.sub || '',
          email: decoded.email || decoded.sub || '',
          tenantId: decoded.tenantId || '',
          name: result.name,
          permissions,
        };

        set({
          user,
          token: result.token,
          currentTenantId: user.tenantId,
          isAuthenticated: true,
          isLoading: false,
          name: user.name,
        });

        setAuthToken(result.token);

        return true;
      } catch (error) {
        console.error('[AuthStore] Refresh token error:', toErrorMessage(error));
        set({ isLoading: false });
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();

    return refreshInFlight;
  },

  switchTenant: async (tenantId: string): Promise<boolean> => {
    set({ isLoading: true });

    try {
      const result = await apiSwitchTenant(tenantId);
      const decoded = jwtDecode<DecodedAuthToken>(result.token);
      const permissions = extractPermissionsFromToken(decoded);

      const user: AuthUser = {
        userId: result.userId || decoded.sub || '',
        email: decoded.email || decoded.sub || '',
        tenantId: decoded.tenantId || '',
        name: result.name,
        permissions,
      };

      set({
        user,
        token: result.token,
        currentTenantId: user.tenantId,
        isAuthenticated: true,
        isLoading: false,
        name: user.name,
      });

      setAuthToken(result.token);

      return true;
    } catch (error) {
      console.error('[AuthStore] Switch tenant error:', toErrorMessage(error));
      set({ isLoading: false });
      return false;
    }
  },

  validateToken: async (): Promise<boolean> => {
    const { token } = get();
    if (!token) return false;

    try {
      const response = await fetch('/api/auth/validate', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) return false;

      return await response.json();
    } catch (error) {
      console.error('[AuthStore] Token validation error:', toErrorMessage(error));
      return false;
    }
  },

  setLoading: (loading: boolean) => {
    set({ isLoading: loading });
  },

  setTenantAccesses: (accesses: TenantAccess[]) => {
    set({ tenantAccesses: accesses });
  },

  loadTenantAccesses: async () => {
    set({ isLoading: true });

    try {
      const response = await getUserTenantAccesses();

      set({
        tenantAccesses: response.accessibleTenants,
        currentTenantId: response.currentTenantId,
        isLoading: false,
      });

      return response;
    } catch (error) {
      console.error('[AuthStore] Failed to load tenant accesses:', toErrorMessage(error));
      set({ isLoading: false });
      throw error;
    }
  },

  setToken: (token: string) => {
    try {
      const decoded = jwtDecode<DecodedAuthToken>(token);
      const permissions = extractPermissionsFromToken(decoded);
      const currentUser = get().user;

      set({
        token,
        user: currentUser ? {
          ...currentUser,
          tenantId: decoded.tenantId || '',
          permissions,
        } : null,
        isAuthenticated: true,
        currentTenantId: decoded.tenantId || '',
        name: currentUser?.name || null,
      });

      setAuthToken(token);
    } catch (error) {
      console.error('[AuthStore] Error updating token:', toErrorMessage(error));
    }
  },

  clearAuth: () => {
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      tenantAccesses: [],
      currentTenantId: null,
      name: null,
    });

    setAuthToken(null);
  },
}));

export const hasPermission = (permission: string): boolean => {
  const { user } = useAuthStore.getState();
  return user?.permissions?.includes(permission) || false;
};

export const hasAnyPermission = (permissions: string[]): boolean => {
  const { user } = useAuthStore.getState();
  return permissions.some(permission =>
    user?.permissions?.includes(permission)
  ) || false;
};

export const hasAllPermissions = (permissions: string[]): boolean => {
  const { user } = useAuthStore.getState();
  return permissions.every(permission =>
    user?.permissions?.includes(permission)
  ) || false;
};

export const getCurrentTenantAccess = (): TenantAccess | null => {
  const { currentTenantId, tenantAccesses } = useAuthStore.getState();
  return tenantAccesses.find(access => access.tenantId === currentTenantId) || null;
};

registerRefreshTokenHandler(() => useAuthStore.getState().refreshToken());
