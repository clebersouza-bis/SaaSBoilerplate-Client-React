import * as React from 'react';
import { useContext, useEffect } from 'react';
import { Navigate, useLocation } from '@tanstack/react-router';
import { useAuthStore } from '../stores/auth.store';
import { AuthContext } from './auth-context';
import { usePermissions } from '../hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
}

export function ProtectedRoute({ 
  children, 
  requiredPermissions = [] 
}: ProtectedRouteProps) {
  const { isAuthenticated } = useAuthStore();
  const { hasAllPermissions } = usePermissions();
  const authContext = useContext(AuthContext);
  const location = useLocation();
  const { t } = useTranslation();

  // Re-validate in the background at most once a minute per route change, so
  // navigating around doesn't spam the validate endpoint.
  useEffect(() => {
    if (!isAuthenticated || !authContext) return;

    const shouldValidate = () => {
      if (!authContext.lastValidation) return true;

      const now = Date.now();
      const timeSinceLastValidation = now - authContext.lastValidation.current;

      return timeSinceLastValidation > 60000;
    };

    if (shouldValidate()) {
      authContext.validateSession().catch((error) => {
        console.error('[ProtectedRoute] Background validation failed:', error);
      });
    }
  }, [isAuthenticated, location.pathname, authContext]);

  if (authContext?.isInitializing) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  // Check permissions (LOCAL - não chama API)
  const hasRequiredPermissions = requiredPermissions.length === 0 
    ? true 
    : hasAllPermissions(requiredPermissions);

  // Não autenticado
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  // Sem permissões
  if (!hasRequiredPermissions) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-2xl font-bold text-red-600">
          {t('auth.accessDenied', { defaultValue: 'Access Denied' })}
        </h1>
        <p className="text-gray-600 mt-2">
          {t('auth.requiredPermissions', { defaultValue: 'Required permissions' })}: {requiredPermissions.join(', ')}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
