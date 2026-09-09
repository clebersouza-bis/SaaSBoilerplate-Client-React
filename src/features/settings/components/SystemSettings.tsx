// features/settings/components/SystemSettings.tsx
import { Terminal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/useTranslation';

export function SystemSettings() {
  const { t } = useTranslation();

  return (
    <Card className="border-border bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Terminal className="h-5 w-5 text-orange-500" />
          {t('settings.system')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{t('settings.systemNotImplemented')}</p>
      </CardContent>
    </Card>
  );
}
