// features/dashboard/components/DashboardPage.tsx
import { Link } from '@tanstack/react-router';
import {
  AlarmClock,
  AlertTriangle,
  BedDouble,
  ChevronRight,
  ClipboardList,
  ConciergeBell,
  DoorOpen,
  Gem,
  Hourglass,
  LogIn,
  LogOut,
  PackageSearch,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { OpsPageHeader, PropertyGate } from '@/features/operations/components/PropertyGate';
import { StatCard } from '@/features/operations/components/StatCard';
import { TicketPriorityBadge } from '@/features/operations/components/OpsBadges';
import type { PropertyDto } from '@/features/operations/api/types';
import { useRoomBoard, useRoomSummary, useTicketSummary, useTickets } from '@/features/operations/hooks/useOperationsQueries';
import { useHousekeepingBoard, useMyHousekeepingTasks } from '@/features/operations/hooks/useHousekeeping';
import { useLostFoundSummary, useStays } from '@/features/operations/hooks/useExtrasQueries';
import { formatRelative } from '@/features/operations/utils/format';
import { hotelToday } from '@/features/operations/utils/business-date';

/**
 * "Today" at the hotel: what is coming in and going out, how far housekeeping is, what is
 * late. Every block checks its own permission, so the same page works for the GM, the desk
 * and an attendant.
 */
export function DashboardPage() {
  return (
    <div className="space-y-6">
      <PropertyGate>{(property) => <Today property={property} />}</PropertyGate>
    </div>
  );
}

function Today({ property }: { property: PropertyDto }) {
  const { t, currentLanguage } = useTranslation();
  const { permissions } = usePermissions();
  const has = (p: string) => permissions.includes(p);
  const canGuests = has('guests.read');
  const canTickets = has('tickets.read');
  const canHk = has('housekeeping.read');
  const canLost = has('lostfound.read');
  const isAttendant = has('housekeeping.clean') && !has('housekeeping.plan');

  const today = hotelToday(property.timeZone);
  const reserved = useStays(property.id, { status: 'Reserved', pageSize: 100 }, canGuests);
  const inHouse = useStays(property.id, { status: 'InHouse', pageSize: 100 }, canGuests);
  const roomSummary = useRoomSummary(property.id).data;
  const rooms = useRoomBoard(property.id).data ?? [];
  const tickets = useTicketSummary(canTickets ? property.id : null).data;
  const overdue = useTickets(canTickets ? property.id : null, { overdue: true, activeOnly: true, sort: 'due', pageSize: 5 }).data?.items ?? [];
  const board = useHousekeepingBoard(property.id, canHk).data;
  const mine = useMyHousekeepingTasks(property.id, isAttendant).data ?? [];
  const lost = useLostFoundSummary(property.id, canLost).data;

  const arrivals = (reserved.data?.items ?? []).filter((s) => s.arrivalDate <= today);
  const departures = (inHouse.data?.items ?? []).filter((s) => s.departureDate <= today);
  const roomById = new Map(rooms.map((r) => [r.id, r]));
  const arrivalsNoRoom = arrivals.filter((s) => !s.roomId);
  const arrivalsNotReady = arrivals.filter((s) => {
    const room = s.roomId ? roomById.get(s.roomId) : undefined;
    return room && room.housekeepingStatus !== 'Clean' && room.housekeepingStatus !== 'Inspected';
  });
  const rework = (board?.tasks ?? []).filter((x) => x.reworkCount > 0 && (x.status === 'Pending' || x.status === 'InProgress'));
  const occupancy = roomSummary && roomSummary.total > 0 ? Math.round((roomSummary.occupied / roomSummary.total) * 100) : null;
  const hkDone = board ? board.totals.cleaned + board.totals.inspected + board.totals.skipped : 0;
  const myLeft = mine.filter((x) => x.status === 'Pending' || x.status === 'InProgress');

  const dateLabel = new Intl.DateTimeFormat(currentLanguage, { weekday: 'long', day: 'numeric', month: 'long' }).format(
    new Date(`${today}T12:00:00`)
  );

  const attention: { key: string; icon: React.ComponentType<{ className?: string }>; tone: string; text: string; to: string }[] = [];
  if (canTickets && (tickets?.overdue ?? 0) > 0)
    attention.push({ key: 'overdue', icon: AlarmClock, tone: 'text-red-600', text: t('today.attention.overdue', { count: tickets!.overdue }), to: '/operations/tickets' });
  if (canGuests && arrivalsNoRoom.length > 0)
    attention.push({ key: 'noroom', icon: BedDouble, tone: 'text-amber-600', text: t('today.attention.noRoom', { count: arrivalsNoRoom.length }), to: '/operations/front-desk' });
  if (canGuests && arrivalsNotReady.length > 0)
    attention.push({ key: 'notready', icon: DoorOpen, tone: 'text-amber-600', text: t('today.attention.notReady', { count: arrivalsNotReady.length, rooms: arrivalsNotReady.map((s) => s.roomNumber).join(', ') }), to: '/operations/housekeeping' });
  if (canHk && rework.length > 0)
    attention.push({ key: 'rework', icon: AlertTriangle, tone: 'text-orange-600', text: t('today.attention.rework', { count: rework.length, rooms: rework.map((x) => x.roomNumber).join(', ') }), to: '/operations/housekeeping' });
  if (canHk && (board?.totals.unassigned ?? 0) > 0)
    attention.push({ key: 'unassigned', icon: Sparkles, tone: 'text-sky-600', text: t('today.attention.unassignedRooms', { count: board!.totals.unassigned }), to: '/operations/housekeeping' });
  if (canTickets && (tickets?.unassigned ?? 0) > 0)
    attention.push({ key: 'unassignedTickets', icon: ClipboardList, tone: 'text-sky-600', text: t('today.attention.unassignedTickets', { count: tickets!.unassigned }), to: '/operations/tickets' });
  if ((roomSummary?.outOfOrder ?? 0) > 0)
    attention.push({ key: 'ooo', icon: Wrench, tone: 'text-muted-foreground', text: t('today.attention.outOfOrder', { count: roomSummary!.outOfOrder }), to: '/operations/rooms' });
  if (canLost && (lost?.holdExpired ?? 0) > 0)
    attention.push({ key: 'lost', icon: Hourglass, tone: 'text-muted-foreground', text: t('today.attention.lostExpired', { count: lost!.holdExpired }), to: '/operations/lost-found' });

  return (
    <>
      <OpsPageHeader title={t('today.title')} subtitle={dateLabel} icon={Sun} />

      {isAttendant && (
        <Link to="/operations/housekeeping" className="block">
          <Card className="border-primary/40 bg-primary/5 transition-colors hover:border-primary">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{t('today.myRoute')}</p>
                <p className="text-2xl font-bold">{t('today.roomsLeft', { count: myLeft.length })}</p>
              </div>
              <ChevronRight className="h-6 w-6 text-primary" />
            </CardContent>
          </Card>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {canGuests && <StatCard label={t('today.stats.arrivals')} value={arrivals.length} icon={LogIn} tone="info" />}
        {canGuests && <StatCard label={t('today.stats.departures')} value={departures.length} icon={LogOut} tone="warning" />}
        <StatCard label={t('today.stats.occupancy')} value={occupancy ?? undefined} icon={BedDouble} tone="default" />
        <StatCard label={t('today.stats.dirty')} value={roomSummary?.dirty} icon={Sparkles} tone={(roomSummary?.dirty ?? 0) > 0 ? 'danger' : 'muted'} />
        {canTickets && <StatCard label={t('today.stats.openTickets')} value={(tickets?.open ?? 0) + (tickets?.inProgress ?? 0)} icon={ClipboardList} tone="info" />}
        {canTickets && <StatCard label={t('today.stats.overdue')} value={tickets?.overdue} icon={AlarmClock} tone={(tickets?.overdue ?? 0) > 0 ? 'danger' : 'muted'} />}
      </div>
      {occupancy !== null && (
        <p className="-mt-3 text-xs text-muted-foreground">{t('today.occupancyNote', { occupied: roomSummary!.occupied, total: roomSummary!.total })}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t('today.attention.title')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {attention.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t('today.attention.allClear')}</p>
            ) : (
              attention.map((a) => (
                <Link key={a.key} to={a.to} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-accent">
                  <a.icon className={cn('h-4 w-4 shrink-0', a.tone)} />
                  <span className="flex-1">{a.text}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              ))
            )}
            {overdue.length > 0 && (
              <div className="mt-3 space-y-1 border-t pt-3">
                {overdue.map((x) => (
                  <Link
                    key={x.id}
                    to="/operations/tickets"
                    search={{ property: property.id, ticket: x.id } as never}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                  >
                    <span className="font-mono text-xs text-muted-foreground">#{x.number}</span>
                    <span className="flex-1 truncate">{x.title}{x.roomNumber ? ` · ${x.roomNumber}` : ''}</span>
                    <TicketPriorityBadge priority={x.priority} />
                    {x.dueAt && <span className="text-xs text-red-600">{formatRelative(x.dueAt, currentLanguage)}</span>}
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          {canHk && board && board.totals.total > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base">
                  {t('today.housekeeping.title')}
                  <span className="text-sm font-normal text-muted-foreground">
                    {t('today.housekeeping.progress', { done: hkDone, total: board.totals.total })}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Meter value={hkDone} max={board.totals.total} />
                <p className="text-xs text-muted-foreground">
                  {t('today.housekeeping.breakdown', {
                    cleaning: board.totals.inProgress,
                    toInspect: board.totals.cleaned,
                    left: board.totals.pending,
                    hours: (board.totals.remainingMinutes / 60).toFixed(1),
                  })}
                </p>
                {board.attendants.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {board.attendants.map((a) => (
                      <li key={a.userId} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium">{a.name}</span>
                          <span className="tabular-nums text-muted-foreground">{a.done}/{a.tasks}</span>
                        </div>
                        <Meter value={a.done} max={a.tasks} thin />
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}
          {canHk && board && board.totals.total === 0 && (
            <Card>
              <CardContent className="flex items-center justify-between gap-3 p-5 text-sm">
                <span className="text-muted-foreground">{t('today.housekeeping.noPlan')}</span>
                <Link to="/operations/housekeeping" className="font-medium text-primary">{t('today.housekeeping.buildPlan')}</Link>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t('today.shortcuts')}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {canGuests && <Shortcut to="/operations/front-desk" icon={ConciergeBell} label={t('navigation.frontDesk')} />}
              {canTickets && <Shortcut to="/operations/tickets" icon={ClipboardList} label={t('navigation.tickets')} />}
              {canHk && <Shortcut to="/operations/housekeeping" icon={Sparkles} label={t('navigation.housekeeping')} />}
              {canLost && <Shortcut to="/operations/lost-found" icon={PackageSearch} label={t('navigation.lostFound')} badge={lost?.valuablesOpen ? <Gem className="h-3 w-3 text-purple-600" /> : null} />}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function Meter({ value, max, thin }: { value: number; max: number; thin?: boolean }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-muted', thin ? 'h-1.5' : 'h-2.5')} role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Shortcut({ to, icon: Icon, label, badge }: { to: string; icon: React.ComponentType<{ className?: string }>; label: string; badge?: React.ReactNode }) {
  return (
    <Link to={to} className="flex items-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium hover:border-primary/50 hover:bg-accent">
      <Icon className="h-4 w-4 text-primary" />
      <span className="flex-1 truncate">{label}</span>
      {badge}
    </Link>
  );
}
