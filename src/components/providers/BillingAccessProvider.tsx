import { useEffect, useState } from 'react';
import { BillingAccessBlockedModal } from '@/components/modals/BillingAccessBlockedModal';
import { BillingAccessBlockedEvent } from '@/types/errors';

export function BillingAccessProvider({ children }: { children: React.ReactNode }) {
  const [billingBlock, setBillingBlock] = useState<{
    show: boolean;
    error?: {
      code?: string;
      message?: string;
      severity?: 'warning' | 'blocking';
      subscriptionStatus?: string;
      gracePeriodEndsUtc?: string;
    };
  }>({ show: false });

  useEffect(() => {
    const isBillingRemediationRoute = () =>
      window.location.pathname.startsWith('/settings/billing') ||
      (window.location.pathname.startsWith('/settings') &&
        new URLSearchParams(window.location.search).get('tab') === 'billing');

    const handleBillingAccessBlocked = (event: CustomEvent<BillingAccessBlockedEvent>) => {
      if (isBillingRemediationRoute()) {
        setBillingBlock({ show: false });
        return;
      }

      const { detail } = event;

      setBillingBlock((current) => {
        if (
          current.show &&
          current.error?.code === detail.code &&
          current.error?.message === detail.message
        ) {
          return current;
        }

        return {
          show: true,
          error: {
            code: detail.code,
            message: detail.message,
            severity: detail.severity,
            subscriptionStatus: detail.subscriptionStatus,
            gracePeriodEndsUtc: detail.gracePeriodEndsUtc,
          },
        };
      });
    };

    const handleRouteChange = () => {
      if (isBillingRemediationRoute()) {
        setBillingBlock({ show: false });
      }
    };

    window.addEventListener('billingAccessBlocked', handleBillingAccessBlocked as EventListener);
    window.addEventListener('popstate', handleRouteChange);

    return () => {
      window.removeEventListener('billingAccessBlocked', handleBillingAccessBlocked as EventListener);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  return (
    <>
      {children}
      <BillingAccessBlockedModal
        open={billingBlock.show}
        onOpenChange={() => setBillingBlock({ show: false })}
        error={billingBlock.error}
      />
    </>
  );
}
