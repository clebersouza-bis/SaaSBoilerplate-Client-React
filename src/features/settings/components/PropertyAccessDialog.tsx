import { useEffect, useState } from 'react';
import { Building2, Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/useTranslation';
import { propertyAccessApi } from '@/features/operations/api/extras.api';
import { useProperties } from '@/features/operations/hooks/useOperationsQueries';

interface Props {
  user: { id: string; name: string } | null;
  onClose: () => void;
}

/** Which hotels a team member works in: all of them, or only the ones ticked. */
export function PropertyAccessDialog({ user, onClose }: Props) {
  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
      {user && <Body user={user} onClose={onClose} />}
    </Dialog>
  );
}

function Body({ user, onClose }: { user: { id: string; name: string }; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const properties = useProperties().data?.items ?? [];
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [all, setAll] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    let alive = true;
    propertyAccessApi
      .get(user.id)
      .then((access) => {
        if (!alive) return;
        setAll(access.allProperties);
        setSelected(new Set(access.propertyIds));
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user.id]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      await propertyAccessApi.set(user.id, { allProperties: all, propertyIds: all ? [] : Array.from(selected) });
      toast({ title: t('settings.propertyAccess.saved', { name: user.name }) });
      void queryClient.invalidateQueries({ queryKey: ['ops'] });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>{t('settings.propertyAccess.title', { name: user.name })}</DialogTitle>
        <DialogDescription>{t('settings.propertyAccess.description')}</DialogDescription>
      </DialogHeader>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-4">
          <label className="flex items-center justify-between rounded-md border p-3">
            <span className="text-sm font-medium">{t('settings.propertyAccess.all')}</span>
            <Switch checked={all} onCheckedChange={setAll} />
          </label>
          {!all && (
            <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border p-2">
              {properties.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-center gap-3 rounded px-2 py-2 hover:bg-accent">
                  <Checkbox checked={selected.has(p.id)} onCheckedChange={() => toggle(p.id)} />
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{p.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button onClick={() => void save()} disabled={loading || saving || (!all && selected.size === 0)}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t('common.save')}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
