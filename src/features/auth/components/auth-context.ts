import { createContext, useContext } from 'react';
import type { MutableRefObject } from 'react';

export interface AuthContextType {
  isInitializing: boolean;
  isValidating: boolean;
  switchTenant: (tenantId: string) => Promise<void>;
  validateSession: (force?: boolean) => Promise<boolean>;
  lastValidation: MutableRefObject<number>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
