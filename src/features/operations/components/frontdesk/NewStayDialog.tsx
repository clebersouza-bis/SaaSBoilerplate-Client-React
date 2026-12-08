import { useEffect, useState } from 'react';
import { Loader2, Search, Star, UserPlus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { RoomPicker } from '../RoomPicker';
import { guestsApi, staysApi } from '../../api/extras.api';
import type { GuestDto } from '../../api/extras.types';
import { useOpsMutation } from '../../hooks/useOperationsQueries';
import { addDays, nightsBetween } from '../../utils/business-date';

interface Props {
  propertyId: string;
  today: string;
  open: boolean;
  /** Walk-in: arrives today and is checked in right away. */
  walkIn: boolean;
  onClose: () => void;
}

export function NewStayDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={(open) => !open && props.onClose()}>
      {props.open && <Body {...props} />}
    </Dialog>
  );
}

function Body({ propertyId, today, walkIn, onClose }: Props) {
  const { t } = useTranslation();
  const [guest, setGuest] = useState<GuestDto | null>(null);
  const [creatingGuest, setCreatingGuest] = useState(false);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [vip, setVip] = useState(false);
  const [arrival, setArrival] = useState(today);
  const [departure, setDeparture] = useState(addDays(today, 1));
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [room, setRoom] = useState<{ id: string; number: string } | null>(null);
  const [notes, setNotes] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);

  const nights = nightsBetween(arrival, departure);

  const save = useOpsMutation({
    mutationFn: async () => {
      let guestId = guest?.id;
      if (!guestId) {
        const created = await guestsApi.create({
          firstName: first.trim(),
          lastName: last.trim() || null,
          email: email.trim() || null,
          phone: phone.trim() || null,
          isVip: vip,
          isActive: true,
        });
        guestId = created.id;
      }
      const stay = await staysApi.create(propertyId, {
        guestId,
        roomId: room?.id ?? null,
        arrivalDate: walkIn ? today : arrival,
        departureDate: departure,
        adults,
        children,
        externalReservationRef: reference.trim() || null,
        notes: notes.trim() || null,
      });
      if (walkIn) await staysApi.checkIn(propertyId, stay.id);
      return stay;
    },
    invalidate: [[propertyId, 'stays'], [propertyId, 'rooms']],
    successMessage: walkIn ? t('operations.frontDesk.done.walkIn') : t('operations.frontDesk.done.reserved'),
    onSuccess: onClose,
  });

  const submit = () => {
    if (!guest && !first.trim()) return setError(t('operations.frontDesk.form.guestRequired'));
    if (nights < 1) return setError(t('operations.frontDesk.form.datesInvalid'));
    if (walkIn && !room) return setError(t('operations.frontDesk.form.roomRequired'));
    setError(null);
    save.mutate(undefined);
  };

  return (
    <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{walkIn ? t('operations.frontDesk.walkIn') : t('operations.frontDesk.newReservation')}</DialogTitle>
        <DialogDescription>{walkIn ? t('operations.frontDesk.walkInHint') : t('operations.frontDesk.newReservationHint')}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <section className="space-y-2">
          <Label>{t('operations.frontDesk.form.guest')}</Label>
          {guest ? (
            <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
              <span className="flex items-center gap-2">
                {guest.isVip && <Star className="h-4 w-4 fill-amber-400 text-amber-400" />}
                <span className="font-medium">{guest.fullName}</span>
                <span className="text-muted-foreground">{guest.email ?? guest.phone ?? ''}</span>
              </span>
              <Button variant="ghost" size="sm" onClick={() => setGuest(null)}>
                {t('common.change')}
              </Button>
            </div>
          ) : creatingGuest ? (
            <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-2">
              <Input placeholder={t('operations.frontDesk.form.firstName')} value={first} onChange={(e) => setFirst(e.target.value)} autoFocus />
              <Input placeholder={t('operations.frontDesk.form.lastName')} value={last} onChange={(e) => setLast(e.target.value)} />
              <Input placeholder={t('operations.frontDesk.form.email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input placeholder={t('operations.frontDesk.form.phone')} value={phone} onChange={(e) => setPhone(e.target.value)} />
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <Switch checked={vip} onCheckedChange={setVip} />
                {t('operations.frontDesk.vip')}
              </label>
              <Button variant="ghost" size="sm" className="justify-start sm:col-span-2" onClick={() => setCreatingGuest(false)}>
                {t('operations.frontDesk.form.searchInstead')}
              </Button>
            </div>
          ) : (
            <GuestSearch onPick={setGuest} onCreate={(name) => {
              const [f, ...rest] = name.trim().split(' ');
              setFirst(f ?? '');
              setLast(rest.join(' '));
              setCreatingGuest(true);
            }} />
          )}
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          {!walkIn && (
            <div className="space-y-1.5">
              <Label htmlFor="fd-arrival">{t('operations.frontDesk.form.arrival')}</Label>
              <Input id="fd-arrival" type="date" min={today} value={arrival} onChange={(e) => {
                setArrival(e.target.value);
                if (e.target.value >= departure) setDeparture(addDays(e.target.value, 1));
              }} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="fd-departure">{t('operations.frontDesk.form.departure')}</Label>
            <Input id="fd-departure" type="date" min={addDays(walkIn ? today : arrival, 1)} value={departure} onChange={(e) => setDeparture(e.target.value)} />
          </div>
          <div className={cn('flex items-end text-sm text-muted-foreground', walkIn && 'sm:col-span-1')}>
            {t('operations.frontDesk.nights', { count: nights })}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:col-span-2">
            <div className="space-y-1.5">
              <Label htmlFor="fd-adults">{t('operations.frontDesk.form.adults')}</Label>
              <Input id="fd-adults" type="number" min={1} max={20} value={adults} onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fd-children">{t('operations.frontDesk.form.children')}</Label>
              <Input id="fd-children" type="number" min={0} max={20} value={children} onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))} />
            </div>
          </div>
        </section>

        <section className="space-y-1.5">
          <Label>{t('operations.frontDesk.form.room')}</Label>
          <RoomPicker propertyId={propertyId} value={room} onChange={setRoom} />
          {!walkIn && <p className="text-xs text-muted-foreground">{t('operations.frontDesk.form.roomLater')}</p>}
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="fd-ref">{t('operations.frontDesk.form.reference')}</Label>
            <Input id="fd-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="BKG-123456" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="fd-notes">{t('operations.frontDesk.form.notes')}</Label>
            <Textarea id="fd-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('operations.frontDesk.form.notesPlaceholder')} />
          </div>
        </section>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button onClick={submit} disabled={save.isPending}>
          {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {walkIn ? t('operations.frontDesk.actions.checkInNow') : t('operations.frontDesk.actions.reserve')}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function GuestSearch({ onPick, onCreate }: { onPick: (g: GuestDto) => void; onCreate: (name: string) => void }) {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const handle = window.setTimeout(() => setTerm(input.trim()), 250);
    return () => window.clearTimeout(handle);
  }, [input]);

  const results = useQuery({
    queryKey: ['guests', 'search', term],
    queryFn: () => guestsApi.search(term),
    enabled: term.length >= 2,
  });

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('operations.frontDesk.form.searchGuest')} autoFocus />
      </div>
      {term.length >= 2 && (
        <div className="max-h-48 overflow-y-auto rounded-md border">
          {(results.data?.items ?? []).map((g) => (
            <button key={g.id} type="button" onClick={() => onPick(g)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent">
              {g.isVip && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
              <span className="font-medium">{g.fullName}</span>
              <span className="truncate text-muted-foreground">{g.email ?? g.phone ?? ''}</span>
            </button>
          ))}
          <button type="button" onClick={() => onCreate(input)} className="flex w-full items-center gap-2 border-t px-3 py-2 text-left text-sm text-primary hover:bg-accent">
            <UserPlus className="h-4 w-4" />
            {t('operations.frontDesk.form.newGuest', { name: input.trim() })}
          </button>
        </div>
      )}
      {term.length < 2 && (
        <Button variant="link" className="h-auto p-0 text-sm" onClick={() => onCreate('')}>
          <UserPlus className="mr-1 h-4 w-4" />
          {t('operations.frontDesk.form.newGuestBlank')}
        </Button>
      )}
    </div>
  );
}
