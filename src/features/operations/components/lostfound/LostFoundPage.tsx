import { useEffect, useMemo, useState } from 'react';
import { Archive, Camera, Gem, Hourglass, PackageSearch, Plus, Search, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { OpsPageHeader, PropertyGate } from '../PropertyGate';
import { StatCard } from '../StatCard';
import type { PropertyDto } from '../../api/types';
import type { ListLostItemsParams } from '../../api/extras.types';
import { useLostFoundSummary, useLostItems } from '../../hooks/useExtrasQueries';
import { useDeepLink } from '../../hooks/useDeepLink';
import { formatRelative } from '../../utils/format';
import { LogLostItemDialog } from './LogLostItemDialog';
import { LostItemSheet } from './LostItemSheet';
import { LOST_STATUS_STYLES, formatDate } from './lostfound-styles';

type View = 'open' | 'Claimed' | 'expired' | 'valuable' | 'closed' | 'all';

export function LostFoundPage() {
  return (
    <div className="space-y-6">
      <PropertyGate>{(property) => <LostFound property={property} />}</PropertyGate>
    </div>
  );
}

function LostFound({ property }: { property: PropertyDto }) {
  const { t, currentLanguage } = useTranslation();
  const { permissions } = usePermissions();
  const canLog = permissions.includes('lostfound.log') || permissions.includes('lostfound.manage');

  const linked = useDeepLink('item');
  const [selectedId, setSelectedId] = useState<string | null>(linked);
  useEffect(() => {
    if (linked) setSelectedId(linked);
  }, [linked]);

  const [view, setView] = useState<View>('open');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [logOpen, setLogOpen] = useState(false);

  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const params: ListLostItemsParams = useMemo(
    () => ({
      status: view === 'expired' || view === 'valuable' ? 'open' : view,
      holdExpired: view === 'expired' ? true : undefined,
      search: search || undefined,
      pageSize: 100,
    }),
    [view, search]
  );

  const summary = useLostFoundSummary(property.id).data;
  const query = useLostItems(property.id, params);
  const items = (query.data?.items ?? []).filter((x) => view !== 'valuable' || x.isValuable);

  return (
    <>
      <OpsPageHeader
        title={t('operations.lostFound.title')}
        subtitle={t('operations.lostFound.subtitle')}
        icon={PackageSearch}
        actions={
          canLog && (
            <Button onClick={() => setLogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              {t('operations.lostFound.logAction')}
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label={t('operations.lostFound.summary.stored')} value={summary?.stored} icon={Archive} tone="info" active={view === 'open'} onClick={() => setView('open')} />
        <StatCard label={t('operations.lostFound.summary.claimed')} value={summary?.claimed} icon={UserCheck} tone="warning" active={view === 'Claimed'} onClick={() => setView(view === 'Claimed' ? 'open' : 'Claimed')} />
        <StatCard label={t('operations.lostFound.summary.valuables')} value={summary?.valuablesOpen} icon={Gem} tone="default" active={view === 'valuable'} onClick={() => setView(view === 'valuable' ? 'open' : 'valuable')} />
        <StatCard label={t('operations.lostFound.summary.expired')} value={summary?.holdExpired} icon={Hourglass} tone={summary?.holdExpired ? 'danger' : 'muted'} active={view === 'expired'} onClick={() => setView(view === 'expired' ? 'open' : 'expired')} />
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs value={view === 'closed' || view === 'all' ? view : 'open'} onValueChange={(v) => setView(v as View)}>
          <TabsList>
            <TabsTrigger value="open">{t('operations.lostFound.views.open')}</TabsTrigger>
            <TabsTrigger value="closed">{t('operations.lostFound.views.closed')}</TabsTrigger>
            <TabsTrigger value="all">{t('operations.lostFound.views.all')}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative md:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder={t('operations.lostFound.searchPlaceholder')} />
        </div>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-14 text-center">
            <PackageSearch className="h-10 w-10 text-muted-foreground/60" />
            <p className="font-medium">{query.isLoading ? t('common.loading') : t('operations.lostFound.empty')}</p>
            {!query.isLoading && <p className="max-w-sm text-sm text-muted-foreground">{t('operations.lostFound.emptyHint')}</p>}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className="rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-muted-foreground">{item.tag}</span>
                  {item.isValuable && <Gem className="h-3.5 w-3.5 text-purple-600" aria-label={t('operations.lostFound.valuable')} />}
                </div>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', LOST_STATUS_STYLES[item.status])}>
                  {t(`operations.lostFound.status.${item.status}`)}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 font-medium">{item.description}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {[
                  t(`operations.lostFound.category.${item.category}`),
                  item.roomNumber && t('operations.tickets.roomLabel', { number: item.roomNumber }),
                  item.locationName,
                  formatRelative(item.foundAt, currentLanguage),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className={cn('text-muted-foreground', item.holdExpired && 'font-medium text-red-600')}>
                  {item.status === 'Stored' || item.status === 'Claimed'
                    ? t('operations.lostFound.heldUntil', { date: formatDate(item.holdUntil, currentLanguage) })
                    : item.ownerName ?? ''}
                </span>
                {item.photoCount > 0 && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Camera className="h-3 w-3" />
                    {item.photoCount}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      <LogLostItemDialog
        propertyId={property.id}
        open={logOpen}
        onClose={() => setLogOpen(false)}
        onLogged={(item) => {
          setLogOpen(false);
          setSelectedId(item.id);
        }}
      />
      <LostItemSheet propertyId={property.id} itemId={selectedId} onClose={() => setSelectedId(null)} />
    </>
  );
}
