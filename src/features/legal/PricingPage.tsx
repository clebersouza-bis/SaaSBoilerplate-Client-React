import { useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';

/** /pricing is the public name of the plans page (/subscription). */
export function PricingPage() {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: '/subscription', replace: true });
  }, [navigate]);
  return null;
}
