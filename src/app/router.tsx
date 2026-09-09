import * as React from 'react';
import { createRouter, createRoute, createRootRoute } from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { RouteLoader } from './RouteLoader';
import { NotFoundPage } from './NotFoundPage';

const LoginForm = React.lazy(() =>
  import('@/features/auth/components/LoginForm').then((module) => ({ default: module.LoginForm }))
);
const RegisterForm = React.lazy(() =>
  import('@/features/auth/components/RegisterForm').then((module) => ({ default: module.RegisterForm }))
);
const SubscriptionPage = React.lazy(() =>
  import('@/features/subscription/components/SubscriptionPage').then((module) => ({
    default: module.SubscriptionPage,
  }))
);
const ForgotPasswordForm = React.lazy(() =>
  import('@/features/auth/components/ForgotPasswordForm').then((module) => ({
    default: module.ForgotPasswordForm,
  }))
);
const ResetPasswordForm = React.lazy(() =>
  import('@/features/auth/components/ResetPasswordForm').then((module) => ({
    default: module.ResetPasswordForm,
  }))
);
const VerifyEmailPage = React.lazy(() =>
  import('@/features/auth/components/VerifyEmailPage').then((module) => ({
    default: module.VerifyEmailPage,
  }))
);
const InviteConfirmationPage = React.lazy(() =>
  import('@/features/auth/components/InviteConfirmationPage').then((module) => ({
    default: module.InviteConfirmationPage,
  }))
);
const DashboardPage = React.lazy(() =>
  import('@/features/dashboard/components/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  }))
);
const ProfilePage = React.lazy(() =>
  import('@/features/auth/components/ProfilePage').then((module) => ({ default: module.ProfilePage }))
);
const CustomersPage = React.lazy(() =>
  import('@/features/customers/components/CustomersPage').then((module) => ({
    default: module.CustomersPage,
  }))
);
const CustomerDetailsPage = React.lazy(() =>
  import('@/features/customers/components/CustomerDetailsPage').then((module) => ({
    default: module.CustomerDetailsPage,
  }))
);
const SettingsPage = React.lazy(() =>
  import('@/features/settings/components/SettingsPage').then((module) => ({
    default: module.SettingsPage,
  }))
);

function renderLazy(Component: React.LazyExoticComponent<React.ComponentType>) {
  return (
    <React.Suspense fallback={<RouteLoader />}>
      <Component />
    </React.Suspense>
  );
}

function renderProtected(
  Component: React.LazyExoticComponent<React.ComponentType>,
  requiredPermissions?: string[]
) {
  return (
    <ProtectedRoute requiredPermissions={requiredPermissions}>
      <AppLayout>
        <React.Suspense fallback={<RouteLoader />}>
          <Component />
        </React.Suspense>
      </AppLayout>
    </ProtectedRoute>
  );
}

const rootRoute = createRootRoute({
  notFoundComponent: () => <NotFoundPage />,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: () => renderLazy(LoginForm),
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/register',
  component: () => renderLazy(RegisterForm),
});

const subscriptionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/subscription',
  component: () => renderLazy(SubscriptionPage),
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  component: () => renderLazy(ForgotPasswordForm),
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  component: () => renderLazy(ResetPasswordForm),
});

const verifyEmailPage = createRoute({
  getParentRoute: () => rootRoute,
  path: '/verify-email',
  component: () => renderLazy(VerifyEmailPage),
});

const inviteConfirmationPage = createRoute({
  getParentRoute: () => rootRoute,
  path: '/invite/confirm',
  component: () => renderLazy(InviteConfirmationPage),
  validateSearch: (search: Record<string, unknown>) => ({
    token: search.token as string | undefined,
    email: search.email as string | undefined,
  }),
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => renderProtected(DashboardPage, ['dashboard.view']),
});

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/profile',
  component: () => renderProtected(ProfilePage),
});

const customersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/customers',
  component: () => renderProtected(CustomersPage, ['customers.read']),
});

const customerDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/customers/$id',
  component: () => renderProtected(CustomerDetailsPage, ['customers.read']),
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: () => renderProtected(SettingsPage, ['settings.view']),
});

const settingsBillingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings/billing',
  component: () => (
    <ProtectedRoute requiredPermissions={['settings.view']}>
      <AppLayout>
        <React.Suspense fallback={<RouteLoader />}>
          <SettingsPage initialTab="billing" />
        </React.Suspense>
      </AppLayout>
    </ProtectedRoute>
  ),
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  registerRoute,
  subscriptionRoute,
  dashboardRoute,
  customersRoute,
  customerDetailsRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  settingsRoute,
  settingsBillingRoute,
  verifyEmailPage,
  profileRoute,
  inviteConfirmationPage,
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
