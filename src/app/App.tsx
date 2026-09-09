import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { Toaster } from 'sonner';
import { BillingAccessProvider } from '@/components/providers/BillingAccessProvider';
import { ConfirmationDialogProvider } from '@/components/providers/ConfirmationDialogProvider';
import { PermissionErrorProvider } from '@/components/providers/PermissionErrorProvider';
import { AuthProvider } from '@/features/auth/components/AuthProvider';
import { router } from './router';

const DebugPermissions = import.meta.env.DEV
  ? React.lazy(() =>
      import('@/components/DebugPermissions').then((module) => ({
        default: module.DebugPermissions,
      }))
    )
  : null;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <PermissionErrorProvider>
          <ConfirmationDialogProvider>
            <BillingAccessProvider>
              {DebugPermissions ? (
                <React.Suspense fallback={null}>
                  <DebugPermissions />
                </React.Suspense>
              ) : null}

              <RouterProvider router={router} />

              <Toaster position="top-right" richColors closeButton duration={3000} />
            </BillingAccessProvider>
          </ConfirmationDialogProvider>
        </PermissionErrorProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
