import { useState } from 'react';
import { Gem, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { RoomPicker } from '../RoomPicker';
import { lostFoundApi } from '../../api/extras.api';
import { LOST_ITEM_CATEGORIES, type LostItemCategory, type LostItemDto } from '../../api/extras.types';
import { useOpsMutation } from '../../hooks/useOperationsQueries';
import { VALUABLE_CATEGORIES } from './lostfound-styles';

interface Props {
  propertyId: string;
  open: boolean;
  onClose: () => void;
  onLogged: (item: LostItemDto) => void;
  /** Pre-filled when logging from a room (housekeeping card, room board). */
  room?: { id: string; number: string } | null;
}

/** Quick log from the floor: what, where, where it is kept now. Photos are added right after. */
export function LogLostItemDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={(open) => !open && props.onClose()}>
      {props.open && <Body {...props} />}
    </Dialog>
  );
}

function Body({ propertyId, onClose, onLogged, room: initialRoom }: Props) {
  const { t } = useTranslation();
  const [category, setCategory] = useState<LostItemCategory | null>(null);
  const [description, setDescription] = useState('');
  const [room, setRoom] = useState<{ id: string; number: string } | null>(initialRoom ?? null);
  const [foundWhere, setFoundWhere] = useState('');
  const [storage, setStorage] = useState('');
  const [valuable, setValuable] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isValuable = valuable ?? (category ? VALUABLE_CATEGORIES.includes(category) : false);

  const log = useOpsMutation({
    mutationFn: () =>
      lostFoundApi.log(propertyId, {
        category: category!,
        description: description.trim(),
        isValuable,
        roomId: room?.id ?? null,
        foundWhere: foundWhere.trim() || null,
        storageLocation: storage.trim() || null,
      }),
    invalidate: [[propertyId, 'lost-found']],
    successMessage: (item) => t('operations.lostFound.logged', { tag: item.tag }),
    onSuccess: (item) => onLogged(item),
  });

  const submit = () => {
    if (!category) return setError(t('operations.lostFound.form.categoryRequired'));
    if (!description.trim()) return setError(t('operations.lostFound.form.descriptionRequired'));
    setError(null);
    log.mutate(undefined);
  };

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle>{t('operations.lostFound.logTitle')}</DialogTitle>
        <DialogDescription>{t('operations.lostFound.logDescription')}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>{t('operations.lostFound.form.category')}</Label>
          <div className="flex flex-wrap gap-2">
            {LOST_ITEM_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={cn(
                  'rounded-full border px-3 py-1 text-sm transition-colors',
                  category === c ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/60'
                )}
              >
                {t(`operations.lostFound.category.${c}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="lf-desc">{t('operations.lostFound.form.description')}</Label>
          <Textarea
            id="lf-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('operations.lostFound.form.descriptionPlaceholder')}
            rows={2}
            maxLength={500}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{t('operations.lostFound.form.room')}</Label>
            <RoomPicker propertyId={propertyId} value={room} onChange={setRoom} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lf-where">{t('operations.lostFound.form.foundWhere')}</Label>
            <Input
              id="lf-where"
              value={foundWhere}
              onChange={(e) => setFoundWhere(e.target.value)}
              placeholder={t('operations.lostFound.form.foundWherePlaceholder')}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="lf-storage">{t('operations.lostFound.form.storage')}</Label>
          <Input
            id="lf-storage"
            value={storage}
            onChange={(e) => setStorage(e.target.value)}
            placeholder={t('operations.lostFound.form.storagePlaceholder')}
          />
        </div>

        <label className="flex items-center justify-between rounded-md border p-3">
          <span className="flex items-center gap-2 text-sm">
            <Gem className="h-4 w-4 text-purple-600" />
            <span>
              <span className="font-medium">{t('operations.lostFound.form.valuable')}</span>
              <span className="block text-xs text-muted-foreground">{t('operations.lostFound.form.valuableHint')}</span>
            </span>
          </span>
          <Switch checked={isValuable} onCheckedChange={setValuable} />
        </label>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button onClick={submit} disabled={log.isPending}>
          {log.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t('operations.lostFound.logAction')}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
