import { useState } from 'react';
import { Gem, Loader2, MapPin, Package, Truck, Trash2, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { lostFoundApi } from '../../api/extras.api';
import type { LostItemDto, LostItemReturnMethod } from '../../api/extras.types';
import { useLostItem } from '../../hooks/useExtrasQueries';
import { useOpsMutation } from '../../hooks/useOperationsQueries';
import { formatDateTime } from '../../utils/format';
import { PhotoStrip } from '../photos/PhotoStrip';
import { LOST_STATUS_STYLES, formatDate } from './lostfound-styles';

interface Props {
  propertyId: string;
  itemId: string | null;
  onClose: () => void;
}

export function LostItemSheet({ propertyId, itemId, onClose }: Props) {
  const query = useLostItem(propertyId, itemId);
  return (
    <Sheet open={!!itemId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        {query.data ? (
          <Detail propertyId={propertyId} item={query.data} />
        ) : (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

type Panel = null | 'claim' | 'return' | 'dispose';

function Detail({ propertyId, item }: { propertyId: string; item: LostItemDto }) {
  const { t, currentLanguage } = useTranslation();
  const { permissions } = usePermissions();
  const canManage = permissions.includes('lostfound.manage');
  const canLog = permissions.includes('lostfound.log') || canManage;
  const open = item.status === 'Stored' || item.status === 'Claimed';
  const [panel, setPanel] = useState<Panel>(null);

  const where = [item.roomNumber && t('operations.tickets.roomLabel', { number: item.roomNumber }), item.locationName, item.foundWhere]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="space-y-5">
      <SheetHeader className="space-y-1 text-left">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-mono font-semibold text-foreground">{item.tag}</span>
          <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', LOST_STATUS_STYLES[item.status])}>
            {t(`operations.lostFound.status.${item.status}`)}
          </span>
          {item.isValuable && (
            <span className="flex items-center gap-1 text-xs text-purple-700 dark:text-purple-300">
              <Gem className="h-3 w-3" />
              {t('operations.lostFound.valuable')}
            </span>
          )}
        </div>
        <SheetTitle>{item.description}</SheetTitle>
        <SheetDescription>{t(`operations.lostFound.category.${item.category}`)}</SheetDescription>
      </SheetHeader>

      <PhotoStrip propertyId={propertyId} ownerType="LostItem" ownerId={item.id} canAdd={canLog && open} title={t('operations.photos.title')} />

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Info icon={MapPin} label={t('operations.lostFound.foundWhere')} value={where || '–'} />
        <Info label={t('operations.lostFound.foundAt')} value={formatDateTime(item.foundAt, currentLanguage)} />
        <Info label={t('operations.lostFound.foundBy')} value={item.foundByName ?? '–'} />
        <Info icon={Package} label={t('operations.lostFound.storage')} value={item.storageLocation ?? '–'} />
        <Info
          label={t('operations.lostFound.holdUntil')}
          value={formatDate(item.holdUntil, currentLanguage)}
          danger={item.holdExpired}
        />
        <Info icon={UserRound} label={t('operations.lostFound.likelyOwner')} value={item.ownerName ?? item.guestName ?? '–'} />
        {item.ownerContact && <Info label={t('operations.lostFound.contact')} value={item.ownerContact} />}
        {item.returnedAt && (
          <Info
            label={t('operations.lostFound.returnedAt')}
            value={`${formatDateTime(item.returnedAt, currentLanguage)} · ${t(`operations.lostFound.method.${item.returnMethod}`)}`}
          />
        )}
        {item.trackingNumber && <Info icon={Truck} label={t('operations.lostFound.tracking')} value={item.trackingNumber} />}
        {item.disposedAt && (
          <Info label={t('operations.lostFound.disposedAt')} value={`${formatDateTime(item.disposedAt, currentLanguage)} · ${item.disposalNote ?? ''}`} />
        )}
      </dl>

      {canManage && open && (
        <>
          <Separator />
          <div className="flex flex-wrap gap-2">
            <Button variant={panel === 'claim' ? 'default' : 'outline'} onClick={() => setPanel(panel === 'claim' ? null : 'claim')}>
              <UserRound className="mr-2 h-4 w-4" />
              {item.ownerName ? t('operations.lostFound.actions.editOwner') : t('operations.lostFound.actions.claim')}
            </Button>
            <Button
              variant={panel === 'return' ? 'default' : 'outline'}
              onClick={() => setPanel(panel === 'return' ? null : 'return')}
              disabled={!item.ownerName}
              title={!item.ownerName ? t('operations.lostFound.ownerFirst') : undefined}
            >
              <Truck className="mr-2 h-4 w-4" />
              {t('operations.lostFound.actions.return')}
            </Button>
            <Button variant={panel === 'dispose' ? 'destructive' : 'ghost'} className={panel !== 'dispose' ? 'text-destructive' : ''} onClick={() => setPanel(panel === 'dispose' ? null : 'dispose')}>
              <Trash2 className="mr-2 h-4 w-4" />
              {t('operations.lostFound.actions.dispose')}
            </Button>
          </div>
          {panel === 'claim' && <ClaimForm propertyId={propertyId} item={item} onDone={() => setPanel(null)} />}
          {panel === 'return' && <ReturnForm propertyId={propertyId} item={item} onDone={() => setPanel(null)} />}
          {panel === 'dispose' && <DisposeForm propertyId={propertyId} item={item} onDone={() => setPanel(null)} />}
        </>
      )}
    </div>
  );
}

function Info({ label, value, icon: Icon, danger }: { label: string; value: string; icon?: React.ComponentType<{ className?: string }>; danger?: boolean }) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-xs text-muted-foreground">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
      </dt>
      <dd className={cn('font-medium', danger && 'text-red-600')}>{value}</dd>
    </div>
  );
}

function ClaimForm({ propertyId, item, onDone }: { propertyId: string; item: LostItemDto; onDone: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(item.ownerName ?? item.guestName ?? '');
  const [contact, setContact] = useState(item.ownerContact ?? '');
  const claim = useOpsMutation({
    mutationFn: () => lostFoundApi.claim(propertyId, item.id, { ownerName: name.trim(), ownerContact: contact.trim() || null, guestId: item.guestId ?? null }),
    invalidate: [[propertyId, 'lost-found']],
    successMessage: t('operations.lostFound.done.claimed'),
    onSuccess: onDone,
  });
  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="space-y-1.5">
        <Label htmlFor="lf-owner">{t('operations.lostFound.ownerName')}</Label>
        <Input id="lf-owner" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="lf-contact">{t('operations.lostFound.contact')}</Label>
        <Input id="lf-contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder={t('operations.lostFound.contactPlaceholder')} />
      </div>
      <Button onClick={() => claim.mutate(undefined)} disabled={!name.trim() || claim.isPending}>
        {claim.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t('common.save')}
      </Button>
    </div>
  );
}

function ReturnForm({ propertyId, item, onDone }: { propertyId: string; item: LostItemDto; onDone: () => void }) {
  const { t } = useTranslation();
  const [method, setMethod] = useState<LostItemReturnMethod>('PickedUp');
  const [tracking, setTracking] = useState('');
  const ret = useOpsMutation({
    mutationFn: () => lostFoundApi.return(propertyId, item.id, { method, trackingNumber: tracking.trim() || null }),
    invalidate: [[propertyId, 'lost-found']],
    successMessage: t('operations.lostFound.done.returned'),
    onSuccess: onDone,
  });
  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex gap-2">
        {(['PickedUp', 'Shipped'] as const).map((m) => (
          <Button key={m} type="button" variant={method === m ? 'default' : 'outline'} size="sm" onClick={() => setMethod(m)}>
            {t(`operations.lostFound.method.${m}`)}
          </Button>
        ))}
      </div>
      {method === 'Shipped' && (
        <div className="space-y-1.5">
          <Label htmlFor="lf-tracking">{t('operations.lostFound.tracking')}</Label>
          <Input id="lf-tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="1Z…" />
        </div>
      )}
      <Button onClick={() => ret.mutate(undefined)} disabled={ret.isPending || (method === 'Shipped' && !tracking.trim())}>
        {ret.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t('operations.lostFound.actions.confirmReturn', { owner: item.ownerName ?? '' })}
      </Button>
    </div>
  );
}

function DisposeForm({ propertyId, item, onDone }: { propertyId: string; item: LostItemDto; onDone: () => void }) {
  const { t, currentLanguage } = useTranslation();
  const [note, setNote] = useState('');
  const [early, setEarly] = useState(false);
  const dispose = useOpsMutation({
    mutationFn: () => lostFoundApi.dispose(propertyId, item.id, { note: note.trim(), beforeHoldEnds: early }),
    invalidate: [[propertyId, 'lost-found']],
    successMessage: t('operations.lostFound.done.disposed'),
    onSuccess: onDone,
  });
  const suggestions = [t('operations.lostFound.disposeHints.donated'), t('operations.lostFound.disposeHints.trash'), t('operations.lostFound.disposeHints.finder')];
  return (
    <div className="space-y-3 rounded-md border border-destructive/40 p-3">
      <div className="flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <Button key={s} type="button" variant="outline" size="sm" onClick={() => setNote(s)}>
            {s}
          </Button>
        ))}
      </div>
      <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={t('operations.lostFound.disposePlaceholder')} />
      {!item.holdExpired && (
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>{t('operations.lostFound.disposeEarly', { date: formatDate(item.holdUntil, currentLanguage) })}</span>
          <Switch checked={early} onCheckedChange={setEarly} />
        </label>
      )}
      <Button
        variant="destructive"
        onClick={() => dispose.mutate(undefined)}
        disabled={!note.trim() || (!item.holdExpired && !early) || dispose.isPending}
      >
        {dispose.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t('operations.lostFound.actions.confirmDispose')}
      </Button>
    </div>
  );
}
