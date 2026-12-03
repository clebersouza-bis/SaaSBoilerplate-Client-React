import { useState } from 'react';
import { ArrowRight, Building2, CalendarClock, Check, Loader2, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/useTranslation';
import type { BillingPlanOption, PropertyBilling } from '@/features/billing/api/types';
import {
  useBillingPlanOptions,
  useChangePropertyPlan,
  usePropertyBilling,
  useSetContractedRooms,
} from '@/features/billing/hooks/useBilling';

interface PlanChangeIntent {
  property: PropertyBilling;
  target: BillingPlanOption;
}

/**
 * Per-hotel plans of the contract: each hotel picks its plan and is billed per room.
 * One subscription and one invoice for the tenant; this card shows how it adds up.
 */
export function PropertyPlansCard({ canManage }: { canManage: boolean }) {
  const { t, formatCurrency, formatDate } = useTranslation();
  const overviewQuery = usePropertyBilling();
  const optionsQuery = useBillingPlanOptions(canManage);
  const changePlan = useChangePropertyPlan();
  const [intent, setIntent] = useState<PlanChangeIntent | null>(null);

  const overview = overviewQuery.data;
  const options = optionsQuery.data ?? [];
  const money = (cents: number, currency: string) => formatCurrency(cents / 100, currency.toUpperCase());
  const cycleLabel = t(`billingPage.properties.cycle.${overview?.billingCycle === 'yearly' ? 'yearly' : 'monthly'}`);

  if (overviewQuery.isLoading) {
    return (
      <Card className="border-slate-200">
        <CardContent className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t('billingPage.loading')}
        </CardContent>
      </Card>
    );
  }

  if (!overview) {
    return null;
  }

  const isUpgrade = intent ? intent.target.unitAmountCents >= intent.property.unitAmountCents : false;

  const confirmChange = async () => {
    if (!intent) return;
    try {
      const [result] = await changePlan.mutateAsync({
        propertyId: intent.property.propertyId,
        payload: { planCode: intent.target.planCode },
      });
      toast({
        title: t('billingPage.properties.planChanged', { hotel: intent.property.propertyName }),
        description:
          result?.effectiveMode === 'next_cycle'
            ? t('billingPage.properties.planScheduled', {
                plan: intent.target.planName,
                date: formatDate(result.effectiveAtUtc, { dateStyle: 'medium' }),
              })
            : undefined,
      });
      setIntent(null);
    } catch {
      // The API client already shows the server message.
    }
  };

  return (
    <Card className="border-slate-200">
      <CardHeader className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {t('billingPage.properties.title')}
            </CardTitle>
            <p className="max-w-3xl text-sm text-muted-foreground">
              {t('billingPage.properties.subtitle')}{' '}
              {overview.roomOverageMode === 'Block'
                ? t('billingPage.properties.overage.block')
                : t('billingPage.properties.overage.autoExpand')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {overview.syncPending && (
              <Badge variant="outline" className="gap-1">
                <RefreshCw className="h-3 w-3 animate-spin" />
                {t('billingPage.properties.syncPending')}
              </Badge>
            )}
            <div className="rounded-xl border border-slate-200 px-4 py-2 text-right">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {t('billingPage.properties.estimatedTotal', { cycle: cycleLabel })}
              </p>
              <p className="text-lg font-semibold">{money(overview.estimatedTotalCents, overview.currency)}</p>
              <p className="text-xs text-muted-foreground">
                {t('billingPage.properties.billedRoomsTotal', { count: overview.totalBilledRooms })}
              </p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {overview.properties.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('billingPage.properties.empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('billingPage.properties.columns.hotel')}</TableHead>
                  <TableHead>{t('billingPage.properties.columns.plan')}</TableHead>
                  <TableHead className="text-right">{t('billingPage.properties.columns.activeRooms')}</TableHead>
                  <TableHead className="text-right">{t('billingPage.properties.columns.contractedRooms')}</TableHead>
                  <TableHead className="text-right">{t('billingPage.properties.columns.billedRooms')}</TableHead>
                  <TableHead className="text-right">{t('billingPage.properties.columns.amount', { cycle: cycleLabel })}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.properties.map((property) => (
                  <TableRow key={property.propertyId}>
                    <TableCell className="font-medium">
                      <div className="flex flex-wrap items-center gap-2">
                        {property.propertyName}
                        {!property.propertyActive && (
                          <Badge variant="secondary">{t('billingPage.properties.inactive')}</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="min-w-[200px]">
                      {canManage && options.length > 0 ? (
                        <Select
                          value={property.planCode}
                          onValueChange={(code) => {
                            const target = options.find((o) => o.planCode === code);
                            if (target && code !== property.planCode) setIntent({ property, target });
                          }}
                          disabled={changePlan.isPending}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder={property.planName} />
                          </SelectTrigger>
                          <SelectContent>
                            {/* Keep the current plan selectable even if it is no longer sold. */}
                            {!options.some((o) => o.planCode === property.planCode) && (
                              <SelectItem value={property.planCode}>{property.planName}</SelectItem>
                            )}
                            {options.map((option) => (
                              <SelectItem key={option.planCode} value={option.planCode}>
                                {option.planName} · {money(option.unitAmountCents, option.currency)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span>{property.planName}</span>
                      )}
                      {property.pendingPlanCode && property.pendingEffectiveAtUtc && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-amber-700">
                          <CalendarClock className="h-3 w-3" />
                          {t('billingPage.properties.pendingChange', {
                            plan: property.pendingPlanName ?? property.pendingPlanCode,
                            date: formatDate(property.pendingEffectiveAtUtc, { dateStyle: 'medium' }),
                          })}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{property.activeRooms}</TableCell>
                    <TableCell className="text-right">
                      {canManage ? (
                        <ContractedRoomsCell key={`${property.propertyId}:${property.contractedRooms}`} property={property} />
                      ) : (
                        <span className="tabular-nums">{property.contractedRooms}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{property.billedRooms}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {money(property.estimatedAmountCents, property.currency)}
                      <p className="text-xs text-muted-foreground">
                        {t('billingPage.properties.perRoom', { price: money(property.unitAmountCents, property.currency) })}
                      </p>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <Dialog open={!!intent} onOpenChange={(open) => !open && setIntent(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('billingPage.properties.confirm.title', { hotel: intent?.property.propertyName ?? '' })}</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <span>{intent?.property.planName}</span>
                  <ArrowRight className="h-4 w-4" />
                  <span>{intent?.target.planName}</span>
                </div>
                <p>
                  {!overview.hasProviderSubscription
                    ? t('billingPage.properties.confirm.trial')
                    : isUpgrade
                    ? t('billingPage.properties.confirm.upgrade')
                    : t('billingPage.properties.confirm.downgrade')}
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIntent(null)} disabled={changePlan.isPending}>
              {t('common.cancel')}
            </Button>
            <Button onClick={confirmChange} disabled={changePlan.isPending}>
              {changePlan.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('billingPage.properties.confirm.action')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/** Inline editor for the rooms a hotel is contracted for. Remounted (via key) when the server value changes. */
function ContractedRoomsCell({ property }: { property: PropertyBilling }) {
  const { t } = useTranslation();
  const setRooms = useSetContractedRooms();
  const [value, setValue] = useState(String(property.contractedRooms));

  const parsed = Number.parseInt(value, 10);
  const valid = Number.isInteger(parsed) && parsed >= 0;
  const changed = valid && parsed !== property.contractedRooms;

  const save = async () => {
    if (!changed) return;
    try {
      await setRooms.mutateAsync({ propertyId: property.propertyId, rooms: parsed });
      toast({ title: t('billingPage.properties.contractedSaved', { hotel: property.propertyName }) });
    } catch {
      setValue(String(property.contractedRooms));
    }
  };

  return (
    <div className="flex items-center justify-end gap-1">
      <Input
        type="number"
        min={0}
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && save()}
        className="h-9 w-24 text-right tabular-nums"
        aria-label={t('billingPage.properties.columns.contractedRooms')}
        disabled={setRooms.isPending}
      />
      {changed && (
        <Button size="sm" variant="outline" className="h-9 w-9 p-0" onClick={save} disabled={setRooms.isPending}>
          {setRooms.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          <span className="sr-only">{t('common.save')}</span>
        </Button>
      )}
    </div>
  );
}
