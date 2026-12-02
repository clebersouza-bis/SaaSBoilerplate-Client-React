import { useMemo, useState } from 'react';
import { BedDouble, BellOff, Brush, CheckCircle2, LayoutGrid, Loader2, Search, ShieldCheck, Sparkles, User, Wrench } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { OpsPageHeader, PropertyGate } from '../PropertyGate';
import { StatCard } from '../StatCard';
import { RoomSheet } from './RoomSheet';
import { useRoomBoard, useRoomSummary } from '../../hooks/useOperationsQueries';
import type { PropertyDto, RoomDto, RoomHousekeepingStatus } from '../../api/types';
import { HOUSEKEEPING_STYLES, NONE, compareRoomNumbers, fromSelect } from '../../utils/format';

// Rooms without a floor are grouped under "" ; Radix Select needs a non-empty value for them.
const NO_FLOOR = '__nofloor__';

type BoardFilter =
  | { kind: 'all' }
  | { kind: 'housekeeping'; status: RoomHousekeepingStatus }
  | { kind: 'occupied' }
  | { kind: 'vacant' }
  | { kind: 'outOfOrder' }
  | { kind: 'dnd' };

export function RoomBoardPage() {
  return (
    <div className="space-y-6">
      <PropertyGate>{(property) => <RoomBoard property={property} />}</PropertyGate>
    </div>
  );
}

function matches(room: RoomDto, filter: BoardFilter): boolean {
  switch (filter.kind) {
    case 'housekeeping':
      return room.housekeepingStatus === filter.status;
    case 'occupied':
      return room.occupancyStatus === 'Occupied' || room.occupancyStatus === 'DueOut';
    case 'vacant':
      return room.occupancyStatus === 'Vacant' || room.occupancyStatus === 'DueIn';
    case 'outOfOrder':
      return room.isOutOfOrder || room.isOutOfService;
    case 'dnd':
      return room.doNotDisturb;
    default:
      return true;
  }
}

function RoomBoard({ property }: { property: PropertyDto }) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const roomsQuery = useRoomBoard(property.id);
  const summaryQuery = useRoomSummary(property.id);
  const summary = summaryQuery.data;

  const [search, setSearch] = useState('');
  const [floor, setFloor] = useState<string | null>(null);
  const [filter, setFilter] = useState<BoardFilter>({ kind: 'all' });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rooms = useMemo(() => (roomsQuery.data ?? []).filter((r) => r.isActive), [roomsQuery.data]);

  const floors = useMemo(
    () => [...new Set(rooms.map((r) => r.floor ?? ''))].sort((a, b) => compareRoomNumbers(a, b)),
    [rooms]
  );

  const grouped = useMemo(() => {
    const term = search.trim().toLowerCase();
    const visible = rooms
      .filter((r) => (floor === null ? true : (r.floor ?? '') === floor))
      .filter((r) => matches(r, filter))
      .filter((r) => !term || r.number.toLowerCase().includes(term) || (r.roomTypeName ?? '').toLowerCase().includes(term))
      .sort((a, b) => compareRoomNumbers(a.number, b.number));

    const byFloor = new Map<string, RoomDto[]>();
    for (const room of visible) {
      const key = room.floor ?? '';
      byFloor.set(key, [...(byFloor.get(key) ?? []), room]);
    }
    return [...byFloor.entries()].sort(([a], [b]) => compareRoomNumbers(a, b));
  }, [rooms, floor, filter, search]);

  const toggle = (next: BoardFilter) =>
    setFilter((current) => (JSON.stringify(current) === JSON.stringify(next) ? { kind: 'all' } : next));
  const isActive = (f: BoardFilter) => JSON.stringify(filter) === JSON.stringify(f);

  const selected = rooms.find((r) => r.id === selectedId) ?? null;

  return (
    <>
      <OpsPageHeader title={t('operations.rooms.title')} subtitle={t('operations.rooms.subtitle')} icon={LayoutGrid} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        <StatCard
          label={t('operations.enums.housekeeping.Dirty')}
          value={summary?.dirty}
          icon={Brush}
          tone="danger"
          active={isActive({ kind: 'housekeeping', status: 'Dirty' })}
          onClick={() => toggle({ kind: 'housekeeping', status: 'Dirty' })}
        />
        <StatCard
          label={t('operations.enums.housekeeping.InProgress')}
          value={summary?.inProgress}
          icon={Sparkles}
          tone="warning"
          active={isActive({ kind: 'housekeeping', status: 'InProgress' })}
          onClick={() => toggle({ kind: 'housekeeping', status: 'InProgress' })}
        />
        <StatCard
          label={t('operations.enums.housekeeping.Clean')}
          value={summary?.clean}
          icon={CheckCircle2}
          tone="success"
          active={isActive({ kind: 'housekeeping', status: 'Clean' })}
          onClick={() => toggle({ kind: 'housekeeping', status: 'Clean' })}
        />
        <StatCard
          label={t('operations.enums.housekeeping.Inspected')}
          value={summary?.inspected}
          icon={ShieldCheck}
          tone="info"
          active={isActive({ kind: 'housekeeping', status: 'Inspected' })}
          onClick={() => toggle({ kind: 'housekeeping', status: 'Inspected' })}
        />
        <StatCard
          label={t('operations.rooms.summary.occupied')}
          value={summary ? summary.occupied + summary.dueOut : undefined}
          icon={User}
          active={isActive({ kind: 'occupied' })}
          onClick={() => toggle({ kind: 'occupied' })}
        />
        <StatCard
          label={t('operations.rooms.summary.vacant')}
          value={summary ? summary.vacant + summary.dueIn : undefined}
          icon={BedDouble}
          tone="muted"
          active={isActive({ kind: 'vacant' })}
          onClick={() => toggle({ kind: 'vacant' })}
        />
        <StatCard
          label={t('operations.rooms.summary.outOfOrder')}
          value={summary ? summary.outOfOrder + summary.outOfService : undefined}
          icon={Wrench}
          tone="danger"
          active={isActive({ kind: 'outOfOrder' })}
          onClick={() => toggle({ kind: 'outOfOrder' })}
        />
        <StatCard
          label={t('operations.rooms.summary.doNotDisturb')}
          value={summary?.doNotDisturb}
          icon={BellOff}
          tone="muted"
          active={isActive({ kind: 'dnd' })}
          onClick={() => toggle({ kind: 'dnd' })}
        />
      </div>

      <Card>
        <CardContent className="space-y-5 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('operations.rooms.search')}
                className="pl-9"
              />
            </div>
            {floors.length > 1 && (
              <Select
                value={floor === null ? NONE : floor || NO_FLOOR}
                onValueChange={(v) => setFloor(v === NO_FLOOR ? '' : fromSelect(v))}
              >
                <SelectTrigger className="sm:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t('operations.rooms.allFloors')}</SelectItem>
                  {floors.map((f) => (
                    <SelectItem key={f || NO_FLOOR} value={f || NO_FLOOR}>
                      {f ? t('operations.rooms.floorLabel', { floor: f }) : t('operations.rooms.noFloor')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <Legend />

          {roomsQuery.isLoading && (
            <div className="flex h-40 items-center justify-center text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          )}

          {!roomsQuery.isLoading && rooms.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-12 text-center text-muted-foreground">
              <BedDouble className="h-8 w-8" />
              <p>{t('operations.rooms.empty')}</p>
              {permissions.includes('properties.create') && (
                <Button asChild variant="outline">
                  <Link to="/operations/setup">{t('operations.rooms.emptyAction')}</Link>
                </Button>
              )}
            </div>
          )}

          {!roomsQuery.isLoading && rooms.length > 0 && grouped.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">{t('operations.rooms.noMatches')}</p>
          )}

          {grouped.map(([floorKey, floorRooms]) => (
            <section key={floorKey || 'none'} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {floorKey ? t('operations.rooms.floorLabel', { floor: floorKey }) : t('operations.rooms.noFloor')}
                <span className="ml-2 font-normal normal-case">({floorRooms.length})</span>
              </h3>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10">
                {floorRooms.map((room) => (
                  <RoomTile key={room.id} room={room} onClick={() => setSelectedId(room.id)} />
                ))}
              </div>
            </section>
          ))}
        </CardContent>
      </Card>

      <RoomSheet propertyId={property.id} room={selected} onClose={() => setSelectedId(null)} />
    </>
  );
}

function RoomTile({ room, onClick }: { room: RoomDto; onClick: () => void }) {
  const { t } = useTranslation();
  const blocked = room.isOutOfOrder || room.isOutOfService;
  const occupied = room.occupancyStatus === 'Occupied' || room.occupancyStatus === 'DueOut';

  return (
    <button
      type="button"
      onClick={onClick}
      title={[
        t(`operations.enums.housekeeping.${room.housekeepingStatus}`),
        t(`operations.enums.occupancy.${room.occupancyStatus}`),
        blocked ? room.outOfOrderReason : null,
      ]
        .filter(Boolean)
        .join(' · ')}
      className={cn(
        'relative flex h-20 flex-col justify-between rounded-lg border-2 p-2 text-left transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary',
        HOUSEKEEPING_STYLES[room.housekeepingStatus].tile,
        blocked && 'bg-[repeating-linear-gradient(135deg,transparent,transparent_6px,rgba(0,0,0,0.06)_6px,rgba(0,0,0,0.06)_12px)]'
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-lg font-bold leading-none">{room.number}</span>
        <span className="flex gap-0.5">
          {occupied && <User className="h-3.5 w-3.5 text-foreground/70" />}
          {room.doNotDisturb && <BellOff className="h-3.5 w-3.5 text-purple-600" />}
          {blocked && <Wrench className="h-3.5 w-3.5 text-red-600" />}
        </span>
      </div>
      <div className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
        <span className="truncate">{room.roomTypeCode ?? ''}</span>
        {room.occupancyStatus === 'DueOut' && <span className="font-semibold text-amber-700">{t('operations.rooms.dueOutShort')}</span>}
        {room.occupancyStatus === 'DueIn' && <span className="font-semibold text-sky-700">{t('operations.rooms.dueInShort')}</span>}
      </div>
    </button>
  );
}

function Legend() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {(['Dirty', 'InProgress', 'Clean', 'Inspected'] as const).map((s) => (
        <span key={s} className="flex items-center gap-1.5">
          <span className={cn('h-2.5 w-2.5 rounded-full', HOUSEKEEPING_STYLES[s].dot)} />
          {t(`operations.enums.housekeeping.${s}`)}
        </span>
      ))}
      <span className="flex items-center gap-1.5">
        <User className="h-3.5 w-3.5" />
        {t('operations.rooms.summary.occupied')}
      </span>
      <span className="flex items-center gap-1.5">
        <BellOff className="h-3.5 w-3.5 text-purple-600" />
        {t('operations.rooms.summary.doNotDisturb')}
      </span>
      <span className="flex items-center gap-1.5">
        <Wrench className="h-3.5 w-3.5 text-red-600" />
        {t('operations.rooms.summary.outOfOrder')}
      </span>
    </div>
  );
}
