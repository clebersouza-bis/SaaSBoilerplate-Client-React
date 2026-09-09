import * as React from 'react';
import { useEffect, useState, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { useAuthStore } from '../stores/auth.store';
import { validateToken } from '../api/auth.api';
import { SessionExpiredModal } from './SessionExpiredModal';
import { AuthContext } from './auth-context';

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const {
    token,
    isAuthenticated,
    logout,
    setLoading,
    loadTenantAccesses,
    refreshToken,
    switchTenant,
    clearAuth,
  } = useAuthStore();

  const queryClient = useQueryClient();
  const [isInitializing, setIsInitializing] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [showSessionExpired, setShowSessionExpired] = useState(false);

  const initializationStarted = useRef(false);
  const lastValidationTime = useRef<number>(0);
  const validationInProgress = useRef<boolean>(false);
  const lastValidationResult = useRef<boolean>(true);
  const VALIDATION_CACHE_MS = 30000;

  // Validation with a lock so concurrent callers share one in-flight check instead
  // of each firing their own request; waiters resolve with the actual outcome.
  const validateSession = React.useCallback(async (force = false): Promise<boolean> => {
    if (!token) return false;

    const now = Date.now();

    if (validationInProgress.current) {
      return new Promise((resolve) => {
        const checkInterval = setInterval(() => {
          if (!validationInProgress.current) {
            clearInterval(checkInterval);
            resolve(lastValidationResult.current);
          }
        }, 100);
      });
    }

    if (!force && now - lastValidationTime.current < VALIDATION_CACHE_MS) {
      return lastValidationResult.current;
    }

    validationInProgress.current = true;
    setIsValidating(true);

    try {
      const isValid = await validateToken();
      lastValidationTime.current = now;
      lastValidationResult.current = isValid;

      if (!isValid) {
        await logout();
        setShowSessionExpired(true);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[Auth] Validation error:', error);
      lastValidationResult.current = false;
      return false;
    } finally {
      validationInProgress.current = false;
      setIsValidating(false);
    }
  }, [token, logout]);

  useEffect(() => {
    async function initializeAuth() {
      if (initializationStarted.current) {
        return;
      }

      initializationStarted.current = true;
      setLoading(true);
      try {
        const hasSession = await refreshToken();

        if (!hasSession) {
          clearAuth();
          return;
        }

        lastValidationTime.current = Date.now();

        try {
          await loadTenantAccesses();
        } catch (tenantError) {
          console.warn('Failed to load tenant accesses:', tenantError);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        clearAuth();
      } finally {
        setLoading(false);
        setIsInitializing(false);
      }
    }

    initializeAuth();
  }, [clearAuth, loadTenantAccesses, refreshToken, setLoading]);

  // Periodic token validation
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(async () => {
      if (Date.now() - lastValidationTime.current > VALIDATION_CACHE_MS) {
        await validateSession();
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [isAuthenticated, validateSession]);

  const handleSwitchTenant = async (tenantId: string) => {
    setIsValidating(true);
    try {
      const success = await switchTenant(tenantId);
      if (!success) {
        throw new Error('Failed to switch tenant');
      }

      try {
        await loadTenantAccesses();
      } catch (tenantError) {
        console.warn('Failed to reload tenant accesses:', tenantError);
      }

      queryClient.clear();
    } catch (error) {
      console.error('Failed to switch tenant:', error);
      throw error;
    } finally {
      setIsValidating(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        isInitializing,
        isValidating,
        switchTenant: handleSwitchTenant,
        validateSession,
        lastValidation: lastValidationTime,
      }}
    >
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        {children}
        <SessionExpiredModal
          isOpen={showSessionExpired}
          onClose={() => setShowSessionExpired(false)}
          onConfirm={() => {
            logout();
            window.location.href = '/login';
          }}
        />
      </ThemeProvider>
    </AuthContext.Provider>
  );
}
