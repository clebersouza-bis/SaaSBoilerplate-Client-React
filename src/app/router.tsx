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
const TicketsPage = React.lazy(() =>
  import('@/features/operations/components/tickets/TicketsPage').then((module) => ({
    default: module.TicketsPage,
  }))
);
const RoomBoardPage = React.lazy(() =>
  import('@/features/operations/components/rooms/RoomBoardPage').then((module) => ({
    default: module.RoomBoardPage,
  }))
);
const HousekeepingPage = React.lazy(() =>
  import('@/features/operations/components/housekeeping/HousekeepingPage').then((module) => ({
    default: module.HousekeepingPage,
  }))
);
const PropertySetupPage = React.lazy(() =>
  import('@/features/operations/components/setup/PropertySetupPage').then((module) => ({
    default: module.PropertySetupPage,
  }))
);
const FrontDeskPage = React.lazy(() =>
  import('@/features/operations/components/frontdesk/FrontDeskPage').then((module) => ({
    default: module.FrontDeskPage,
  }))
);
const LostFoundPage = React.lazy(() =>
  import('@/features/operations/components/lostfound/LostFoundPage').then((module) => ({
    default: module.LostFoundPage,
  }))
);
const LegalPage = React.lazy(() =>
  import('@/features/legal/LegalPage').then((module) => ({
    default: module.LegalPage,
  }))
);
const PricingPage = React.lazy(() =>
  import('@/features/legal/PricingPage').then((module) => ({
    default: module.PricingPage,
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

const ticketsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/operations/tickets',
  component: () => renderProtected(TicketsPage, ['tickets.read']),
});

const roomBoardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/operations/rooms',
  component: () => renderProtected(RoomBoardPage, ['properties.read']),
});

const housekeepingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/operations/housekeeping',
  component: () => renderProtected(HousekeepingPage, ['housekeeping.read']),
});

const frontDeskRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/operations/front-desk',
  component: () => renderProtected(FrontDeskPage, ['guests.read']),
});

const lostFoundRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/operations/lost-found',
  component: () => renderProtected(LostFoundPage, ['lostfound.read']),
});

const termsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/legal/terms',
  component: () => (
    <React.Suspense fallback={<RouteLoader />}>
      <LegalPage doc="terms" />
    </React.Suspense>
  ),
});

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/legal/privacy',
  component: () => (
    <React.Suspense fallback={<RouteLoader />}>
      <LegalPage doc="privacy" />
    </React.Suspense>
  ),
});

const pricingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/pricing',
  component: () => renderLazy(PricingPage),
});

const propertySetupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/operations/setup',
  component: () => renderProtected(PropertySetupPage, ['properties.read']),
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
  ticketsRoute,
  roomBoardRoute,
  housekeepingRoute,
  frontDeskRoute,
  lostFoundRoute,
  termsRoute,
  privacyRoute,
  pricingRoute,
  propertySetupRoute,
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
