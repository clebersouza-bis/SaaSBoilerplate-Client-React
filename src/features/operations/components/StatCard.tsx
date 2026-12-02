import * as React from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: number | undefined;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: 'default' | 'danger' | 'warning' | 'success' | 'info' | 'muted';
  active?: boolean;
  onClick?: () => void;
}

const tones: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'text-foreground',
  danger: 'text-red-600 dark:text-red-400',
  warning: 'text-amber-600 dark:text-amber-400',
  success: 'text-emerald-600 dark:text-emerald-400',
  info: 'text-sky-600 dark:text-sky-400',
  muted: 'text-muted-foreground',
};

/** Compact KPI tile; clickable tiles act as quick filters. */
export function StatCard({ label, value, icon: Icon, tone = 'default', active, onClick }: StatCardProps) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'rounded-lg border bg-card p-3 text-left transition-colors',
        onClick && 'hover:border-primary/50 hover:bg-accent/40',
        active && 'border-primary ring-1 ring-primary'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {Icon && <Icon className={cn('h-4 w-4', tones[tone])} />}
      </div>
      <div className={cn('mt-1 text-2xl font-bold tabular-nums', tones[tone])}>{value ?? '–'}</div>
    </Comp>
  );
}
