import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { AlertCircle, ArrowUpRight, CalendarClock, CreditCard, Loader2, Receipt, ShieldAlert, Sparkles } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { resendVerificationEmail } from '@/features/auth/api/auth.api';
import { getUserProfile } from '@/features/auth/api/profile.api';
import {
  useBillingHistory,
  useBillingLifecycle,
  useBillingOnboardingStatus,
  useBillingSubscription,
  useCancelSubscription,
  usePauseSubscription,
  useReactivateSubscription,
  useResumeSubscription,
  useStartOnboardingCheckout,
  useUnpauseSubscription,
} from '@/features/billing/hooks/useBilling';
import type { BillingActionResponse, BillingHistoryItem } from '@/features/billing/api/types';
import { extractApiErrorMessage } from '@/lib/api/error-utils';
import { toast } from '@/hooks/use-toast';
import { PropertyPlansCard } from '@/features/billing/components/PropertyPlansCard';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';

const BILLING_SUCCESS_URL = `${window.location.origin}/settings/billing?checkout=success`;
const BILLING_CANCEL_URL = `${window.location.origin}/settings/billing?checkout=cancel`;

type BillingActionType = 'cancel' | 'pause' | 'resume' | 'unpause' | 'reactivate';

function getStatusVariant(status: string): 'default' | 'destructive' {
  return ['past_due', 'canceled', 'unpaid', 'incomplete_expired'].includes(status)
    ? 'destructive'
    : 'default';
}

function getToneClasses(tone: 'danger' | 'warning' | 'success' | 'info' | 'neutral') {
  switch (tone) {
    case 'danger':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700';
    case 'warning':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-700';
    case 'success':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700';
    case 'info':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700';
    default:
      return 'border-slate-500/20 bg-slate-500/5 text-slate-700';
  }
}

function normalizeBillingStatus(value: unknown): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.toLowerCase();
  }

  if (typeof value === 'number') {
    const map: Record<number, string> = {
      0: 'active',
      1: 'past_due',
      2: 'unpaid',
      3: 'paid',
      4: 'trialing',
      5: 'incomplete_expired',
      6: 'paused',
      7: 'canceled',
    };

    return map[value] ?? 'unknown';
  }

  return 'unknown';
}

function formatPlanLabel(planCode: string | null | undefined) {
  if (!planCode) {
    return 'N/A';
  }

  const normalized = planCode.trim().toLowerCase();
  switch (normalized) {
    case 'core':
      return 'ELYON CORE';
    case 'autopilot':
      return 'ELYON AUTOPILOT';
    case 'vision':
      return 'ELYON VISION';
    default:
      return normalized.toUpperCase();
  }
}

function formatMoney(amountCents: number | null, currency: string | null, formatCurrency: (value: number, currency?: string) => string) {
  if (amountCents == null) {
    return null;
  }

  return formatCurrency(amountCents / 100, (currency ?? 'USD').toUpperCase());
}

function formatHistoryStatus(status: string) {
  return status.replace(/_/g, ' ');
}

function formatRelativeDateLabel(
  value: string | null | undefined,
  t: (key: string, variables?: Record<string, string | number | Date>) => string,
) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  const diffMs = date.getTime() - Date.now();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return t('billingPage.relativeDaysAgo', { count: Math.abs(diffDays) });
  }

  if (diffDays === 0) {
    return t('billingPage.relativeToday');
  }

  return t('billingPage.relativeInDays', { count: diffDays });
}

function getHistoryBadgeVariant(item: BillingHistoryItem): 'default' | 'destructive' | 'outline' | 'secondary' {
  const status = item.status.toLowerCase();

  if (status.includes('paid')) {
    return 'default';
  }

  if (status.includes('fail') || status.includes('void') || status.includes('uncollectible')) {
    return 'destructive';
  }

  if (item.source === 'platform') {
    return 'secondary';
  }

  return 'outline';
}

export function BillingPage() {
  const { t, currentLanguage, formatDate, formatCurrency } = useTranslation();
  const { hasPermission } = usePermissions();
  const canManageBilling = hasPermission('billing.pay');
  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['auth', 'profile'],
    queryFn: getUserProfile,
    retry: 1,
  });
  const {
    data: onboardingStatus,
    isLoading: isLoadingOnboarding,
    error: onboardingError,
  } = useBillingOnboardingStatus();
  const { data: subscription, isLoading: isLoadingSubscription, error: subscriptionError } = useBillingSubscription();
  const { data: lifecycle, isLoading: isLoadingLifecycle, error: lifecycleError } = useBillingLifecycle();
  const { data: history, isLoading: isLoadingHistory } = useBillingHistory(20);

  const cancelMutation = useCancelSubscription();
  const pauseMutation = usePauseSubscription();
  const resumeMutation = useResumeSubscription();
  const unpauseMutation = useUnpauseSubscription();
  const reactivateMutation = useReactivateSubscription();
  const startOnboardingCheckoutMutation = useStartOnboardingCheckout();

  const [pendingAction, setPendingAction] = useState<BillingActionType | null>(null);
  const [isResendingVerification, setIsResendingVerification] = useState(false);
  const [verificationSuccessMessage, setVerificationSuccessMessage] = useState<string | null>(null);

  const normalizedProfileEmail = profile?.email?.trim().toLowerCase() ?? null;
  const normalizedSubscriptionOwnerEmail = onboardingStatus?.subscriptionOwnerEmail?.trim().toLowerCase() ?? null;
  const isSubscriptionOwner = Boolean(
    normalizedProfileEmail &&
      normalizedSubscriptionOwnerEmail &&
      normalizedProfileEmail === normalizedSubscriptionOwnerEmail,
  );
  const canCurrentUserResendVerification = isSubscriptionOwner && profile?.emailConfirmed === false;
  const requiresEmailConfirmation = Boolean(onboardingStatus?.requiresSubscriptionOwnerEmailConfirmation);
  const actionLabel: Record<BillingActionType, string> = {
    cancel: t('billingPage.actions.cancel'),
    pause: t('billingPage.actions.pause'),
    resume: t('billingPage.actions.resume'),
    unpause: t('billingPage.actions.unpause'),
    reactivate: t('billingPage.actions.reactivate'),
  };

  const activeMutation =
    pendingAction === 'cancel'
      ? cancelMutation
      : pendingAction === 'pause'
      ? pauseMutation
      : pendingAction === 'resume'
      ? resumeMutation
      : pendingAction === 'unpause'
      ? unpauseMutation
      : pendingAction === 'reactivate'
      ? reactivateMutation
      : null;

  const isAnyLoading =
    cancelMutation.isPending ||
    pauseMutation.isPending ||
    resumeMutation.isPending ||
    unpauseMutation.isPending ||
    reactivateMutation.isPending ||
    startOnboardingCheckoutMutation.isPending;

  const isPaywallError = useMemo(() => {
    const has402 = (err: unknown) => err instanceof AxiosError && err.response?.status === 402;
    return has402(subscriptionError) || has402(lifecycleError);
  }, [lifecycleError, subscriptionError]);

  const nonBlockingDataError = useMemo(() => {
    const candidates = [onboardingError, subscriptionError, lifecycleError];

    return candidates.find((error) => {
      if (!(error instanceof AxiosError)) {
        return Boolean(error);
      }

      return error.response?.status !== 402 && error.response?.status !== 404;
    });
  }, [lifecycleError, onboardingError, subscriptionError]);

  const canStartCheckout = Boolean(onboardingStatus?.allowedActions.includes('create_checkout'));

  const runCheckoutFlow = async () => {
    if (!canManageBilling) {
      return;
    }

    if (requiresEmailConfirmation) {
      toast({
        title: t('billingPage.emailConfirmation.title'),
        description: isSubscriptionOwner
          ? t('billingPage.emailConfirmation.confirmBeforeCheckout')
          : t('billingPage.emailConfirmation.ownerMustConfirm', { email: onboardingStatus?.subscriptionOwnerEmail ?? '' }),
        variant: 'destructive',
      });
      return;
    }

    if (canStartCheckout && onboardingStatus) {
      try {
        const checkout = await startOnboardingCheckoutMutation.mutateAsync({
          // Plans are chosen per hotel (see the hotels card); checkout bills what each hotel uses.
          planCode: null,
          billingCycle: onboardingStatus.selectedBillingCycle,
          successUrl: BILLING_SUCCESS_URL,
          cancelUrl: BILLING_CANCEL_URL,
          quantity: onboardingStatus.quantity,
        });

        window.location.href = checkout.url;
        return;
      } catch (error) {
        toast({
          title: t('billingPage.checkout.unableToStart'),
          description: extractApiErrorMessage(error, {
            fallbackMessage: t('billingPage.emailConfirmation.confirmBeforeCheckout'),
          }),
          variant: 'destructive',
        });
        return;
      }
    }

  };

  const handleResendVerification = async () => {
    if (!profile?.email || profile.emailConfirmed) {
      return;
    }

    try {
      setIsResendingVerification(true);
      setVerificationSuccessMessage(null);
      const response = await resendVerificationEmail(profile.email, currentLanguage);
      const successMessage = response.message || t('billingPage.emailConfirmation.checkInbox');
      setVerificationSuccessMessage(successMessage);

      toast({
        title: t('billingPage.emailConfirmation.sentTitle'),
        description: successMessage,
      });
    } catch (error) {
      toast({
        title: t('billingPage.emailConfirmation.unableToResend'),
        description: extractApiErrorMessage(error, {
          fallbackMessage: t('billingPage.tryAgainLater'),
        }),
        variant: 'destructive',
      });
    } finally {
      setIsResendingVerification(false);
    }
  };

  const executeAction = async () => {
    if (!pendingAction || !canManageBilling) {
      return;
    }

    try {
      let response: BillingActionResponse | null = null;

      if (pendingAction === 'cancel') {
        response = await cancelMutation.mutateAsync({ reason: 'Canceled by user from frontend' });
      } else if (pendingAction === 'pause') {
        response = await pauseMutation.mutateAsync({ reason: 'Paused by user from frontend' });
      } else if (pendingAction === 'resume') {
        response = await resumeMutation.mutateAsync(undefined);
      } else if (pendingAction === 'unpause') {
        response = await unpauseMutation.mutateAsync(undefined);
      } else if (pendingAction === 'reactivate') {
        response = await reactivateMutation.mutateAsync(undefined);
      }

      const message = response?.message?.toLowerCase() ?? '';
      const status = response?.status?.toLowerCase() ?? '';
      const requiresCheckout =
        message.includes('checkout') ||
        message.includes('payment required') ||
        status.includes('checkout_required') ||
        status.includes('payment_required');

      if (pendingAction === 'reactivate' && requiresCheckout) {
        await runCheckoutFlow();
      }

      setPendingAction(null);
    } catch (error) {
      const axiosError = error as AxiosError;
      if (pendingAction === 'reactivate' && axiosError.response?.status === 402) {
        await runCheckoutFlow();
        return;
      }

      setPendingAction(null);
    }
  };

  if (isLoadingOnboarding || isLoadingSubscription || isLoadingLifecycle || (isLoadingProfile && !onboardingStatus)) {
    return (
        <Card>
          <CardContent className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('billingPage.loading')}
          </CardContent>
        </Card>
    );
  }

  const effectiveStatus = normalizeBillingStatus(
    subscription?.status ?? lifecycle?.status ?? (onboardingStatus?.requiresCheckout ? 'onboarding' : 'unknown'),
  );
  const currentPeriodEndValue = subscription?.currentPeriodEndUtc ?? lifecycle?.currentPeriodEndUtc;
  const gracePeriodEndValue = subscription?.gracePeriodEndsUtc ?? lifecycle?.gracePeriodEndsUtc;
  const isTrialExpired =
    effectiveStatus === 'trialing' &&
    Boolean(currentPeriodEndValue) &&
    new Date(currentPeriodEndValue ?? '').getTime() < Date.now();
  const visualStatus = isTrialExpired ? 'trial expired' : effectiveStatus.replace(/_/g, ' ');
  const statusTone: 'danger' | 'warning' | 'success' | 'info' | 'neutral' =
    isTrialExpired || ['past_due', 'canceled', 'unpaid', 'incomplete_expired'].includes(effectiveStatus)
      ? 'danger'
      : effectiveStatus === 'trialing'
      ? 'warning'
      : effectiveStatus === 'active'
      ? 'success'
      : effectiveStatus === 'paused'
      ? 'info'
      : 'neutral';
  const statusMessage = isTrialExpired
    ? t('billingPage.statusMessages.trialExpired')
    : effectiveStatus === 'trialing'
    ? t('billingPage.statusMessages.trialing')
    : effectiveStatus === 'active'
    ? t('billingPage.statusMessages.active')
    : subscription?.hasAccess
    ? t('billingPage.statusMessages.attention')
    : t('billingPage.statusMessages.blocked');
  const shouldShowCheckoutOpportunity =
    canStartCheckout && (effectiveStatus === 'trialing' || onboardingStatus?.requiresCheckout === true);
  const planLabel = formatPlanLabel(onboardingStatus?.selectedPlanCode);
  const billingCycleLabel =
    onboardingStatus?.selectedBillingCycle === 'yearly'
      ? t('billingPage.cycles.yearly')
      : onboardingStatus?.selectedBillingCycle === 'monthly'
      ? t('billingPage.cycles.monthly')
      : t('billingPage.na');
  const accessLabel = isTrialExpired
    ? t('billingPage.access.trialExpired')
    : subscription?.hasAccess
    ? t('billingPage.access.enabled')
    : onboardingStatus?.requiresCheckout
    ? t('billingPage.access.pendingCheckout')
    : t('billingPage.access.blocked');
  const paidInvoices = (history ?? []).filter((item) => item.source === 'stripe' || item.amountCents != null);

  return (
    <div className="space-y-6">
      {nonBlockingDataError && (
        <Alert className="border-amber-500/60 bg-amber-500/10">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertTitle>{t('billingPage.partialData.title')}</AlertTitle>
          <AlertDescription>
            {t('billingPage.partialData.description')}
          </AlertDescription>
        </Alert>
      )}

      {isPaywallError && (
        <Alert className="border-amber-500/60 bg-amber-500/10">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertTitle>{t('billingPage.paymentRequired.title')}</AlertTitle>
          <AlertDescription>
            {t('billingPage.paymentRequired.description')}
          </AlertDescription>
        </Alert>
      )}

      {requiresEmailConfirmation && (
        <Alert className="border-amber-500/60 bg-amber-500/10">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertTitle>{t('billingPage.emailConfirmation.title')}</AlertTitle>
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {isSubscriptionOwner
                ? t('billingPage.emailConfirmation.protectiveDescription')
                : t('billingPage.emailConfirmation.ownerProtectiveDescription', {
                    email: onboardingStatus?.subscriptionOwnerEmail ?? '',
                  })}
            </span>
            {canCurrentUserResendVerification ? (
              <Button variant="outline" onClick={() => void handleResendVerification()} disabled={isResendingVerification}>
                {isResendingVerification ? t('common.sending') : t('auth.resendVerification')}
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      )}

      {verificationSuccessMessage && (
        <Alert className="border-emerald-500/60 bg-emerald-500/10">
          <AlertCircle className="h-4 w-4 text-emerald-600" />
          <AlertTitle>{t('billingPage.emailConfirmation.sentTitle')}</AlertTitle>
          <AlertDescription>{verificationSuccessMessage}</AlertDescription>
        </Alert>
      )}

      {shouldShowCheckoutOpportunity && (
        <Alert className="border-blue-500/60 bg-blue-500/10">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertTitle>
            {onboardingStatus?.requiresCheckout
              ? t('billingPage.checkout.completeSetupTitle')
              : t('billingPage.checkout.activatePaidTitle')}
          </AlertTitle>
          <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {onboardingStatus?.requiresCheckout
                ? t('billingPage.checkout.completeSetupDescription')
                : t('billingPage.checkout.activatePaidDescription')}
            </span>
            <Button
              onClick={() => void runCheckoutFlow()}
              disabled={isAnyLoading || requiresEmailConfirmation || !canManageBilling}
            >
              {onboardingStatus?.requiresCheckout ? t('billingPage.checkout.completeButton') : t('billingPage.checkout.goButton')}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Card className="overflow-hidden border-slate-200">
        <CardHeader className="border-b border-slate-200 bg-[linear-gradient(135deg,rgba(15,23,42,0.04),rgba(59,130,246,0.08))]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CardTitle className="text-2xl">{t('billingPage.overview.title')}</CardTitle>
                <Badge variant={getStatusVariant(effectiveStatus)}>{visualStatus.toUpperCase()}</Badge>
              </div>
              <p className="max-w-3xl text-sm text-muted-foreground">{statusMessage}</p>
            </div>
            <div className={`rounded-2xl border px-4 py-3 text-sm shadow-sm ${getToneClasses(statusTone)}`}>
              <div className="flex items-center gap-2 font-semibold">
                {isTrialExpired ? <ShieldAlert className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                {isTrialExpired ? t('billingPage.health.commercialActionRequired') : t('billingPage.health.title')}
              </div>
              <p className="mt-1 text-xs opacity-90">
                {isTrialExpired
                  ? t('billingPage.health.trialExpiredDescription')
                  : effectiveStatus === 'active'
                  ? t('billingPage.health.activeDescription')
                  : t('billingPage.health.pendingDescription')}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{t('billingPage.summary.plan')}</p>
              <p className="mt-3 text-xl font-semibold">{planLabel}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t('billingPage.summary.billingSuffix', { cycle: billingCycleLabel })}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{t('billingPage.summary.accessState')}</p>
              <p className="mt-3 text-xl font-semibold">{accessLabel}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('billingPage.summary.quantityValue', { count: subscription?.quantity ?? onboardingStatus?.quantity ?? 1 })}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{t('billingPage.summary.currentPeriodEnd')}</p>
              <p className="mt-3 text-lg font-semibold">
                {currentPeriodEndValue ? formatDate(currentPeriodEndValue, { dateStyle: 'medium', timeStyle: 'short' }) : t('billingPage.na')}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {formatRelativeDateLabel(currentPeriodEndValue, t) ?? t('billingPage.summary.noActiveCycle')}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{t('billingPage.summary.gracePeriod')}</p>
              <p className="mt-3 text-lg font-semibold">
                {gracePeriodEndValue ? formatDate(gracePeriodEndValue, { dateStyle: 'medium', timeStyle: 'short' }) : t('billingPage.na')}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {formatRelativeDateLabel(gracePeriodEndValue, t) ?? t('billingPage.summary.noGracePeriod')}
              </p>
            </div>
          </div>

          {isTrialExpired && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-800">
              <div className="flex items-center gap-2 font-semibold">
                <CalendarClock className="h-4 w-4" />
                {t('billingPage.trialExpired.title')}
              </div>
              <p className="mt-2">
                {t('billingPage.trialExpired.descriptionPrefix')} <strong>{t('billingPage.trialExpired.statusLabel')}</strong>,{' '}
                {t('billingPage.trialExpired.descriptionSuffix')}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <PropertyPlansCard canManage={canManageBilling} />

      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle>{t('billingPage.controls.title')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-4 flex items-center gap-2 text-sm font-medium text-slate-700">
              <CreditCard className="h-4 w-4" />
              {t('billingPage.controls.lifecycle')}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!lifecycle?.canCancel || isAnyLoading || !canManageBilling} onClick={() => setPendingAction('cancel')}>
                {actionLabel.cancel}
              </Button>
              <Button variant="outline" disabled={!lifecycle?.canResume || isAnyLoading || !canManageBilling} onClick={() => setPendingAction('resume')}>
                {actionLabel.resume}
              </Button>
              <Button variant="outline" disabled={!lifecycle?.canPause || isAnyLoading || !canManageBilling} onClick={() => setPendingAction('pause')}>
                {actionLabel.pause}
              </Button>
              <Button variant="outline" disabled={!lifecycle?.canUnpause || isAnyLoading || !canManageBilling} onClick={() => setPendingAction('unpause')}>
                {actionLabel.unpause}
              </Button>
              <Button variant="secondary" disabled={!lifecycle?.canReactivate || isAnyLoading || !canManageBilling} onClick={() => setPendingAction('reactivate')}>
                {actionLabel.reactivate}
              </Button>
            </div>
            {!canManageBilling && (
              <p className="mt-3 text-xs text-muted-foreground">{t('billingPage.controls.noPaymentPermission', { defaultValue: 'You do not have permission to manage billing. Contact an administrator to make changes.' })}</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-4 flex items-center gap-2 text-sm font-medium text-slate-700">
              <ArrowUpRight className="h-4 w-4" />
              {t('billingPage.controls.checkoutReadiness')}
            </div>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>{t('billingPage.controls.ownerEmail')}: <span className="font-medium text-foreground">{onboardingStatus?.subscriptionOwnerEmail ?? t('billingPage.na')}</span></p>
              <p>{t('billingPage.controls.recommendedMotion')}: <span className="font-medium text-foreground">{shouldShowCheckoutOpportunity ? t('billingPage.controls.completeCheckout') : t('billingPage.controls.noCheckoutPrompt')}</span></p>
              <p>{t('billingPage.controls.stripeAttachment')}: <span className="font-medium text-foreground">{subscription?.priceId ? t('billingPage.controls.localProfileExists') : t('billingPage.controls.pending')}</span></p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              {t('billingPage.history.title')}
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {t('billingPage.history.description')}
            </p>
          </div>
          <Badge variant="outline">{t('billingPage.history.records', { count: paidInvoices.length })}</Badge>
        </CardHeader>
        <CardContent>
          {isLoadingHistory ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('billingPage.history.loading')}
            </div>
          ) : paidInvoices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-muted-foreground">
              {t('billingPage.history.empty')}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('billingPage.history.columns.bill')}</TableHead>
                  <TableHead>{t('common.status')}</TableHead>
                  <TableHead>{t('billingPage.history.columns.source')}</TableHead>
                  <TableHead>{t('billingPage.history.columns.date')}</TableHead>
                  <TableHead className="text-right">{t('billingPage.history.columns.amount')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paidInvoices.map((item) => (
                  <TableRow key={item.referenceId}>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium">{item.title}</div>
                        <div className="text-xs text-muted-foreground">{item.description ?? item.referenceId}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getHistoryBadgeVariant(item)}>{formatHistoryStatus(item.status)}</Badge>
                    </TableCell>
                    <TableCell className="uppercase text-muted-foreground">{t(`billingPage.history.sources.${item.source}`, { defaultValue: item.source })}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div>{formatDate(item.occurredAtUtc, { dateStyle: 'medium', timeStyle: 'short' })}</div>
                        <div className="text-xs text-muted-foreground">{formatRelativeDateLabel(item.occurredAtUtc, t)}</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">{formatMoney(item.amountCents, item.currency, formatCurrency) ?? t('billingPage.history.pendingAmount')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={pendingAction !== null} onOpenChange={(open) => !open && setPendingAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction ? actionLabel[pendingAction] : t('common.confirm')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction === 'cancel' && t('billingPage.dialog.cancel')}
              {pendingAction === 'pause' && t('billingPage.dialog.pause')}
              {pendingAction === 'resume' && t('billingPage.dialog.resume')}
              {pendingAction === 'unpause' && t('billingPage.dialog.unpause')}
              {pendingAction === 'reactivate' && t('billingPage.dialog.reactivate')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(activeMutation?.isPending)}>{t('common.back')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void executeAction();
              }}
              disabled={Boolean(activeMutation?.isPending)}
            >
              {activeMutation?.isPending ? t('billingPage.processing') : t('common.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
