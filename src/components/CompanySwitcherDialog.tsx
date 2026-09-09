import * as React from 'react';
import { Building2, Check, Loader2, Search, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { setDefaultCompany } from '@/features/auth/api/profile.api';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { useTranslation } from '@/hooks/useTranslation';
import { toast } from '@/hooks/use-toast';
import { extractApiErrorMessage } from '@/lib/api/error-utils';

interface CompanySwitcherDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CompanySwitcherDialog({ open, onOpenChange }: CompanySwitcherDialogProps) {
  const { t } = useTranslation();
  const [search, setSearch] = React.useState('');
  const [switchingCompanyId, setSwitchingCompanyId] = React.useState<string | null>(null);
  const [settingDefaultCompanyId, setSettingDefaultCompanyId] = React.useState<string | null>(null);

  const {
    currentTenantId,
    tenantAccesses,
    switchTenant,
    loadTenantAccesses,
  } = useAuthStore();

  const filteredCompanies = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return tenantAccesses;
    }

    return tenantAccesses.filter((item) => item.tenantName.toLowerCase().includes(term));
  }, [search, tenantAccesses]);

  const handleSwitchCompany = async (tenantId: string) => {
    if (tenantId === currentTenantId) {
      onOpenChange(false);
      return;
    }

    setSwitchingCompanyId(tenantId);
    try {
      const success = await switchTenant(tenantId);
      if (!success) {
        throw new Error('Switch company failed');
      }

      onOpenChange(false);
      window.location.href = '/';
    } catch {
      toast({
        title: t('tenant.switchErrorTitle'),
        description: t('tenant.switchErrorDescription'),
        variant: 'destructive',
      });
    } finally {
      setSwitchingCompanyId(null);
    }
  };

  const handleSetDefaultCompany = async (tenantId: string) => {
    setSettingDefaultCompanyId(tenantId);
    try {
      await setDefaultCompany({ tenantId });
      await loadTenantAccesses();

      toast({
        title: t('tenant.defaultSetTitle'),
        description: t('tenant.defaultSetDescription'),
      });
    } catch (error) {
      toast({
        title: t('tenant.defaultSetErrorTitle'),
        description: extractApiErrorMessage(error, {
          fallbackMessage: t('tenant.defaultSetErrorDescription'),
        }),
        variant: 'destructive',
      });
    } finally {
      setSettingDefaultCompanyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0">
        <DialogHeader className="border-b border-slate-200 px-6 py-5">
          <DialogTitle>{t('tenant.switchTenant')}</DialogTitle>
          <DialogDescription>{t('tenant.switchCompanyDescription')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('tenant.searchTenant')}
              className="pl-9"
            />
          </div>

          <ScrollArea className="h-[420px] pr-3">
            <div className="space-y-3">
              {filteredCompanies.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-muted-foreground">
                  {t('tenant.noTenantFound')}
                </div>
              ) : (
                filteredCompanies.map((company) => {
                  const isCurrent = company.tenantId === currentTenantId;
                  const isSwitching = switchingCompanyId === company.tenantId;
                  const isSettingDefault = settingDefaultCompanyId === company.tenantId;

                  return (
                    <div
                      key={company.tenantId}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex items-start gap-3">
                          <div className="rounded-xl bg-primary/10 p-2">
                            <Building2 className="h-5 w-5 text-primary" />
                          </div>
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="font-semibold">{company.tenantName}</div>
                              {isCurrent ? <Badge variant="secondary">{t('tenant.current')}</Badge> : null}
                              {company.isDefaultLogin ? <Badge variant="outline">{t('tenant.default')}</Badge> : null}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {t('tenant.permissions', { count: company.permissions?.length || 0 })}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!company.isDefaultLogin ? (
                            <Button
                              variant="outline"
                              onClick={() => void handleSetDefaultCompany(company.tenantId)}
                              disabled={isSettingDefault || isSwitching}
                            >
                              {isSettingDefault ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              ) : (
                                <Star className="mr-2 h-4 w-4" />
                              )}
                              {t('tenant.setAsDefault')}
                            </Button>
                          ) : (
                            <Button variant="outline" disabled>
                              <Check className="mr-2 h-4 w-4" />
                              {t('tenant.default')}
                            </Button>
                          )}

                          <Button
                            onClick={() => void handleSwitchCompany(company.tenantId)}
                            disabled={isCurrent || isSwitching || isSettingDefault}
                          >
                            {isSwitching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            {isCurrent ? t('tenant.currentCompany') : t('tenant.enterCompany')}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
