import { Building2 } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

export function AuthBranding() {
  const { t } = useTranslation();

  return (
    <div className="flex justify-center items-center gap-3">
      <div className="h-12 w-12 bg-primary rounded-xl flex items-center justify-center">
        <Building2 className="h-6 w-6 text-white" />
      </div>
      <div className="text-left">
        <h1 className="text-2xl font-bold tracking-tight">
          {t('common.appName', { defaultValue: 'ELYON' })}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t('common.appTagline', { defaultValue: 'AI Hotel Operation' })}
        </p>
      </div>
    </div>
  );
}
