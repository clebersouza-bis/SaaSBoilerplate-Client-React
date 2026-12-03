import { useState } from 'react';
import { Loader2, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from '@/hooks/useTranslation';
import type { HousekeepingAttendantDto } from '../../api/types';
import { useAutoAssign, useHousekeepingAttendants } from '../../hooks/useHousekeeping';

interface Props {
  propertyId: string;
  open: boolean;
  /** Attendants already on today's plan start selected. */
  preselected: string[];
  onClose: () => void;
}

/** Picks who works today and lets the server split the rooms between them by minutes. */
export function AutoAssignDialog({ propertyId, open, preselected, onClose }: Props) {
  const attendantsQuery = useHousekeepingAttendants(propertyId, open);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {open && (
        <AutoAssignBody
          propertyId={propertyId}
          attendants={attendantsQuery.data ?? []}
          loading={attendantsQuery.isLoading}
          preselected={preselected}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}

function AutoAssignBody({
  propertyId,
  attendants,
  loading,
  preselected,
  onClose,
}: {
  propertyId: string;
  attendants: HousekeepingAttendantDto[];
  loading: boolean;
  preselected: string[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<Set<string>>(() => new Set(preselected));
  const [rebalanceAll, setRebalanceAll] = useState(false);
  const autoAssign = useAutoAssign(propertyId, (assigned) => t('operations.housekeeping.autoAssign.done', { count: assigned }));

  const toggle = (id: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const submit = () =>
    autoAssign.mutate({ attendantUserIds: [...picked], rebalanceAll }, { onSuccess: onClose });

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>{t('operations.housekeeping.autoAssign.title')}</DialogTitle>
        <DialogDescription>{t('operations.housekeeping.autoAssign.description')}</DialogDescription>
      </DialogHeader>

      <div className="max-h-72 space-y-1 overflow-y-auto rounded-md border p-2">
        {loading && (
          <p className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('common.loading')}
          </p>
        )}
        {!loading && attendants.length === 0 && (
          <p className="p-2 text-sm text-muted-foreground">{t('operations.housekeeping.autoAssign.noAttendants')}</p>
        )}
        {attendants.map((a) => (
          <label key={a.userId} className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-muted">
            <Checkbox checked={picked.has(a.userId)} onCheckedChange={() => toggle(a.userId)} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{a.name || a.email}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {a.isSupervisor ? t('operations.housekeeping.autoAssign.supervisor') : a.email}
              </span>
            </span>
          </label>
        ))}
      </div>

      <div className="flex items-start justify-between gap-4 rounded-md border p-3">
        <div>
          <Label htmlFor="hk-rebalance">{t('operations.housekeeping.autoAssign.rebalance')}</Label>
          <p className="text-xs text-muted-foreground">{t('operations.housekeeping.autoAssign.rebalanceHint')}</p>
        </div>
        <Switch id="hk-rebalance" checked={rebalanceAll} onCheckedChange={setRebalanceAll} />
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={autoAssign.isPending}>
          {t('common.cancel')}
        </Button>
        <Button onClick={submit} disabled={picked.size === 0 || autoAssign.isPending}>
          {autoAssign.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
          {t('operations.housekeeping.autoAssign.confirm', { count: picked.size })}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
