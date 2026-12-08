import * as React from 'react';
import { Link } from '@tanstack/react-router';
import { Building2, Hotel, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { useCurrentProperty } from '../hooks/useCurrentProperty';
import type { PropertyDto } from '../api/types';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  actions?: React.ReactNode;
}

/** Page title row with the hotel selector, shared by the operations screens. */
export function OpsPageHeader({ title, subtitle, icon: Icon = Hotel, actions }: PageHeaderProps) {
  const { t } = useTranslation();
  const { properties, current, select } = useCurrentProperty();

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {properties.length > 1 && current && (
          <Select value={current.id} onValueChange={select}>
            <SelectTrigger className="w-56" aria-label={t('operations.property.select')}>
              <Building2 className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {properties.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {properties.length === 1 && current && (
          <span className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            {current.name}
          </span>
        )}
        {actions}
      </div>
    </div>
  );
}

interface PropertyGateProps {
  children: (property: PropertyDto) => React.ReactNode;
}

/**
 * Renders its children only once a property is resolved. Shows loading, error and
 * "no hotel yet" states, pointing users who can create one to the setup screen.
 */
export function PropertyGate({ children }: PropertyGateProps) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const { current, isLoading, isError } = useCurrentProperty();

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        {t('common.loading')}
      </div>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          {t('operations.property.loadError')}
        </CardContent>
      </Card>
    );
  }

  if (!current) {
    const canCreate = permissions.includes('properties.create');
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Hotel className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">{t('operations.property.noneTitle')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {canCreate ? t('operations.property.noneDescription') : t('operations.property.noneNoPermission')}
            </p>
          </div>
          {canCreate && (
            <Button asChild>
              <Link to="/operations/setup">{t('operations.property.goToSetup')}</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return <>{children(current)}</>;
}
