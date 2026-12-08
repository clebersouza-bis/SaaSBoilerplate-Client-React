import { useMemo, useState } from 'react';
import { BedDouble, CalendarCheck, ConciergeBell, DoorOpen, LogIn, LogOut, Plus, Star, UserX, Users, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { useConfirmationDialog } from '@/components/providers/ConfirmationDialogProvider';
import { OpsPageHeader, PropertyGate } from '../PropertyGate';
import { StatCard } from '../StatCard';
import { RoomPicker } from '../RoomPicker';
import { staysApi } from '../../api/extras.api';
import type { StayDto } from '../../api/extras.types';
import type { PropertyDto, RoomDto } from '../../api/types';
import { useStays } from '../../hooks/useExtrasQueries';
import { useOpsMutation, useRoomBoard } from '../../hooks/useOperationsQueries';
import { HOUSEKEEPING_STYLES } from '../../utils/format';
import { hotelToday, nightsBetween } from '../../utils/business-date';
import { NewStayDialog } from './NewStayDialog';

type Tab = 'arrivals' | 'departures' | 'inhouse';

export function FrontDeskPage() {
  return (
    <div className="space-y-6">
      <PropertyGate>{(property) => <FrontDesk property={property} />}</PropertyGate>
    </div>
  );
}

function FrontDesk({ property }: { property: PropertyDto }) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const canCreate = permissions.includes('guests.create');
  const today = hotelToday(property.timeZone);

  const [tab, setTab] = useState<Tab>('arrivals');
  const [dialog, setDialog] = useState<null | 'reservation' | 'walkin'>(null);

  // Reserved stays due today or earlier (late arrivals are still at the desk's door).
  const reserved = useStays(property.id, { status: 'Reserved', pageSize: 100 });
  const inHouse = useStays(property.id, { status: 'InHouse', pageSize: 100 });
  const rooms = useRoomBoard(property.id);

  const roomById = useMemo(() => new Map((rooms.data ?? []).map((r) => [r.id, r])), [rooms.data]);

  const arrivals = (reserved.data?.items ?? []).filter((s) => s.arrivalDate <= today).sort(byName);
  const departures = (inHouse.data?.items ?? []).filter((s) => s.departureDate <= today).sort(byRoom);
  const stayingOn = (inHouse.data?.items ?? []).sort(byRoom);
  const vacantReady = (rooms.data ?? []).filter(
    (r) => r.isActive && !r.isOutOfOrder && r.occupancyStatus === 'Vacant' && (r.housekeepingStatus === 'Clean' || r.housekeepingStatus === 'Inspected')
  ).length;

  return (
    <>
      <OpsPageHeader
        title={t('operations.frontDesk.title')}
        subtitle={t('operations.frontDesk.subtitle')}
        icon={ConciergeBell}
        actions={
          canCreate && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setDialog('reservation')}>
                <CalendarCheck className="mr-2 h-4 w-4" />
                {t('operations.frontDesk.newReservation')}
              </Button>
              <Button onClick={() => setDialog('walkin')}>
                <Plus className="mr-2 h-4 w-4" />
                {t('operations.frontDesk.walkIn')}
              </Button>
            </div>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label={t('operations.frontDesk.stats.arrivals')} value={arrivals.length} icon={LogIn} tone="info" active={tab === 'arrivals'} onClick={() => setTab('arrivals')} />
        <StatCard label={t('operations.frontDesk.stats.departures')} value={departures.length} icon={LogOut} tone="warning" active={tab === 'departures'} onClick={() => setTab('departures')} />
        <StatCard label={t('operations.frontDesk.stats.inHouse')} value={stayingOn.length} icon={Users} tone="default" active={tab === 'inhouse'} onClick={() => setTab('inhouse')} />
        <StatCard label={t('operations.frontDesk.stats.readyRooms')} value={vacantReady} icon={BedDouble} tone="success" />
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList>
          <TabsTrigger value="arrivals">{t('operations.frontDesk.tabs.arrivals')}</TabsTrigger>
          <TabsTrigger value="departures">{t('operations.frontDesk.tabs.departures')}</TabsTrigger>
          <TabsTrigger value="inhouse">{t('operations.frontDesk.tabs.inHouse')}</TabsTrigger>
        </TabsList>
        <TabsContent value="arrivals" className="pt-4">
          <StayList stays={arrivals} loading={reserved.isLoading} empty={t('operations.frontDesk.empty.arrivals')}>
            {(stay) => <ArrivalRow key={stay.id} property={property} stay={stay} room={stay.roomId ? roomById.get(stay.roomId) : undefined} today={today} />}
          </StayList>
        </TabsContent>
        <TabsContent value="departures" className="pt-4">
          <StayList stays={departures} loading={inHouse.isLoading} empty={t('operations.frontDesk.empty.departures')}>
            {(stay) => <DepartureRow key={stay.id} property={property} stay={stay} today={today} />}
          </StayList>
        </TabsContent>
        <TabsContent value="inhouse" className="pt-4">
          <StayList stays={stayingOn} loading={inHouse.isLoading} empty={t('operations.frontDesk.empty.inHouse')}>
            {(stay) => <DepartureRow key={stay.id} property={property} stay={stay} today={today} />}
          </StayList>
        </TabsContent>
      </Tabs>

      <NewStayDialog propertyId={property.id} today={today} open={dialog !== null} walkIn={dialog === 'walkin'} onClose={() => setDialog(null)} />
    </>
  );
}

const byName = (a: StayDto, b: StayDto) => Number(b.guestIsVip) - Number(a.guestIsVip) || a.guestName.localeCompare(b.guestName);
const byRoom = (a: StayDto, b: StayDto) => (a.roomNumber ?? '').localeCompare(b.roomNumber ?? '', undefined, { numeric: true });

function StayList({ stays, loading, empty, children }: { stays: StayDto[]; loading: boolean; empty: string; children: (s: StayDto) => React.ReactNode }) {
  const { t } = useTranslation();
  if (stays.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">{loading ? t('common.loading') : empty}</CardContent>
      </Card>
    );
  }
  return <div className="divide-y rounded-lg border bg-card">{stays.map(children)}</div>;
}

function GuestCell({ stay, today }: { stay: StayDto; today: string }) {
  const { t } = useTranslation();
  const nights = nightsBetween(stay.arrivalDate, stay.departureDate);
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        {stay.guestIsVip && <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" aria-label={t('operations.frontDesk.vip')} />}
        <span className="truncate font-medium">{stay.guestName}</span>
        {stay.status === 'Reserved' && stay.arrivalDate < today && <Badge variant="destructive">{t('operations.frontDesk.late')}</Badge>}
        {stay.status === 'InHouse' && stay.departureDate < today && <Badge variant="destructive">{t('operations.frontDesk.overstay')}</Badge>}
      </div>
      <p className="truncate text-xs text-muted-foreground">
        {[
          t('operations.frontDesk.nights', { count: nights }),
          t('operations.frontDesk.party', { adults: stay.adults, children: stay.children }),
          stay.externalReservationRef,
          stay.notes,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
    </div>
  );
}

function ArrivalRow({ property, stay, room, today }: { property: PropertyDto; stay: StayDto; room?: RoomDto; today: string }) {
  const { t } = useTranslation();
  const { confirm } = useConfirmationDialog();
  const { permissions } = usePermissions();
  const canUpdate = permissions.includes('guests.update');
  const [picking, setPicking] = useState(false);
  const invalidate = [[property.id, 'stays'], [property.id, 'rooms']];

  const assign = useOpsMutation({
    mutationFn: (r: { id: string; number: string } | null) =>
      staysApi.update(property.id, stay.id, {
        guestId: stay.guestId,
        roomId: r?.id ?? null,
        arrivalDate: stay.arrivalDate,
        departureDate: stay.departureDate,
        adults: stay.adults,
        children: stay.children,
        externalReservationRef: stay.externalReservationRef ?? null,
        notes: stay.notes ?? null,
      }),
    invalidate,
    onSuccess: () => setPicking(false),
  });
  const checkIn = useOpsMutation({
    mutationFn: () => staysApi.checkIn(property.id, stay.id),
    invalidate,
    successMessage: t('operations.frontDesk.done.checkedIn', { guest: stay.guestName, room: stay.roomNumber ?? '' }),
  });
  const noShow = useOpsMutation({ mutationFn: () => staysApi.noShow(property.id, stay.id), invalidate, successMessage: t('operations.frontDesk.done.noShow') });
  const cancel = useOpsMutation({ mutationFn: () => staysApi.cancel(property.id, stay.id), invalidate, successMessage: t('operations.frontDesk.done.cancelled') });

  const ready = room && (room.housekeepingStatus === 'Clean' || room.housekeepingStatus === 'Inspected') && room.occupancyStatus !== 'Occupied';

  const doCheckIn = async () => {
    if (room && !ready) {
      const ok = await confirm({
        title: t('operations.frontDesk.notReadyTitle', { room: room.number }),
        description: t('operations.frontDesk.notReadyBody', { status: t(`operations.enums.housekeeping.${room.housekeepingStatus}`) }),
        confirmText: t('operations.frontDesk.actions.checkInAnyway'),
      });
      if (!ok) return;
    }
    checkIn.mutate(undefined);
  };

  return (
    <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
      <GuestCell stay={stay} today={today} />
      <div className="flex items-center gap-2 md:w-64">
        {picking ? (
          <div className="w-full">
            <RoomPicker propertyId={property.id} value={null} onChange={(r) => r && assign.mutate(r)} />
          </div>
        ) : room ? (
          <button
            type="button"
            disabled={!canUpdate}
            onClick={() => setPicking(true)}
            className={cn('flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm', HOUSEKEEPING_STYLES[room.housekeepingStatus].tile)}
          >
            <DoorOpen className="h-4 w-4" />
            <span className="font-semibold">{room.number}</span>
            <span className="text-xs">{t(`operations.enums.housekeeping.${room.housekeepingStatus}`)}</span>
          </button>
        ) : (
          canUpdate && (
            <Button variant="outline" size="sm" onClick={() => setPicking(true)}>
              <BedDouble className="mr-2 h-4 w-4" />
              {t('operations.frontDesk.actions.assignRoom')}
            </Button>
          )
        )}
      </div>
      {canUpdate && (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => void doCheckIn()} disabled={!stay.roomId || checkIn.isPending} className={cn(ready && 'bg-emerald-600 hover:bg-emerald-700')}>
            <LogIn className="mr-2 h-4 w-4" />
            {t('operations.frontDesk.actions.checkIn')}
          </Button>
          {stay.arrivalDate <= today && (
            <Button size="sm" variant="ghost" title={t('operations.frontDesk.actions.noShow')} onClick={async () => {
              if (await confirm({ title: t('operations.frontDesk.confirmNoShow', { guest: stay.guestName }) })) noShow.mutate(undefined);
            }}>
              <UserX className="h-4 w-4" />
            </Button>
          )}
          <Button size="sm" variant="ghost" className="text-destructive" title={t('operations.frontDesk.actions.cancel')} onClick={async () => {
            if (await confirm({ title: t('operations.frontDesk.confirmCancel', { guest: stay.guestName }) })) cancel.mutate(undefined);
          }}>
            <XCircle className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

function DepartureRow({ property, stay, today }: { property: PropertyDto; stay: StayDto; today: string }) {
  const { t, currentLanguage } = useTranslation();
  const { confirm } = useConfirmationDialog();
  const { permissions } = usePermissions();
  const canUpdate = permissions.includes('guests.update');
  const checkOut = useOpsMutation({
    mutationFn: () => staysApi.checkOut(property.id, stay.id),
    invalidate: [[property.id, 'stays'], [property.id, 'rooms'], [property.id, 'housekeeping']],
    successMessage: t('operations.frontDesk.done.checkedOut', { guest: stay.guestName }),
  });
  const leavesToday = stay.departureDate <= today;
  const [y, m, d] = stay.departureDate.split('-').map(Number);
  const departure = new Intl.DateTimeFormat(currentLanguage, { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d));

  return (
    <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
      <GuestCell stay={stay} today={today} />
      <div className="flex items-center gap-3 text-sm md:w-64">
        <span className="flex items-center gap-1 font-semibold">
          <DoorOpen className="h-4 w-4 text-muted-foreground" />
          {stay.roomNumber ?? '–'}
        </span>
        <span className={cn('text-muted-foreground', leavesToday && 'font-medium text-amber-700 dark:text-amber-300')}>
          {leavesToday ? t('operations.frontDesk.leavesToday') : t('operations.frontDesk.leaves', { date: departure })}
        </span>
      </div>
      {canUpdate && (
        <Button size="sm" variant={leavesToday ? 'default' : 'outline'} disabled={checkOut.isPending} onClick={async () => {
          if (leavesToday || (await confirm({ title: t('operations.frontDesk.confirmEarlyCheckOut', { guest: stay.guestName }) }))) checkOut.mutate(undefined);
        }}>
          <LogOut className="mr-2 h-4 w-4" />
          {t('operations.frontDesk.actions.checkOut')}
        </Button>
      )}
    </div>
  );
}
