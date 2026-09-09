import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="text-2xl font-bold tracking-tight">{t('common.notFoundTitle')}</h1>
      <p className="max-w-md text-sm text-muted-foreground">{t('common.notFoundDescription')}</p>
      <Button onClick={() => { window.location.href = '/'; }}>{t('common.backToHome')}</Button>
    </div>
  );
}
