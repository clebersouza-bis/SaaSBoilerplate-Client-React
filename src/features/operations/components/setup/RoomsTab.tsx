import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Layers, Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { roomsApi } from '../../api/operations.api';
import type { RoomDto, UpsertRoomRequest } from '../../api/types';
import { useOpsMutation, useRoomTypes, useRooms } from '../../hooks/useOperationsQueries';
import { optStr, str, type FormValues } from '../../utils/form-values';
import { NONE, fromSelect, toSelect } from '../../utils/format';
import { HousekeepingBadge } from '../OpsBadges';
import { ActiveBadge, CrudSection } from './CrudSection';

const PAGE_SIZE = 50;
const MAX_BULK = 500;

export function RoomsTab({ propertyId }: { propertyId: string }) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [bulkOpen, setBulkOpen] = useState(false);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const roomsQuery = useRooms(propertyId, { page, pageSize: PAGE_SIZE, search: search || undefined });
  const roomTypesQuery = useRoomTypes(propertyId);
  const roomTypes = roomTypesQuery.data ?? [];
  const total = roomsQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const toRequest = (v: FormValues): UpsertRoomRequest => ({
    number: str(v.number),
    floor: optStr(v.floor),
    building: optStr(v.building),
    roomTypeId: optStr(v.roomTypeId),
    notes: optStr(v.notes),
    isActive: !!v.isActive,
  });

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={t('operations.rooms.search')}
          className="pl-9"
        />
      </div>

      <CrudSection<RoomDto>
        entityLabel={t('operations.setup.entities.room')}
        description={t('operations.setup.rooms.description', { count: total })}
        items={roomsQuery.data?.items ?? []}
        isLoading={roomsQuery.isLoading}
        itemName={(r) => t('operations.tickets.roomLabel', { number: r.number })}
        emptyText={t('operations.setup.rooms.empty')}
        invalidate={[[propertyId, 'rooms'], [propertyId, 'rooms-summary'], ['properties']]}
        headerActions={
          permissions.includes('properties.create') && (
            <Button variant="outline" onClick={() => setBulkOpen(true)}>
              <Layers className="mr-2 h-4 w-4" />
              {t('operations.setup.rooms.bulkButton')}
            </Button>
          )
        }
        columns={[
          { header: t('operations.setup.rooms.number'), cell: (r) => <span className="font-semibold">{r.number}</span> },
          { header: t('operations.setup.fields.floor'), cell: (r) => r.floor ?? '–' },
          { header: t('operations.setup.rooms.roomType'), cell: (r) => r.roomTypeName ?? '–', className: 'hidden md:table-cell' },
          {
            header: t('operations.rooms.sheet.housekeeping'),
            cell: (r) => <HousekeepingBadge status={r.housekeepingStatus} />,
            className: 'hidden md:table-cell',
          },
          { header: t('common.status'), cell: (r) => <ActiveBadge active={r.isActive} /> },
        ]}
        fields={[
          { name: 'number', label: t('operations.setup.rooms.number'), type: 'text', required: true, maxLength: 20 },
          { name: 'floor', label: t('operations.setup.fields.floor'), type: 'text', maxLength: 20 },
          {
            name: 'roomTypeId',
            label: t('operations.setup.rooms.roomType'),
            type: 'select',
            allowEmpty: true,
            options: roomTypes.filter((x) => x.isActive).map((x) => ({ value: x.id, label: `${x.code} · ${x.name}` })),
          },
          { name: 'building', label: t('operations.setup.rooms.building'), type: 'text', maxLength: 50 },
          { name: 'notes', label: t('operations.setup.fields.notes'), type: 'textarea', maxLength: 500 },
          { name: 'isActive', label: t('operations.setup.active'), type: 'switch' },
        ]}
        toValues={(r) => ({
          number: r?.number ?? '',
          floor: r?.floor ?? '',
          roomTypeId: r?.roomTypeId ?? null,
          building: r?.building ?? '',
          notes: r?.notes ?? '',
          isActive: r?.isActive ?? true,
        })}
        onCreate={(v) => roomsApi.create(propertyId, toRequest(v))}
        onUpdate={(r, v) => roomsApi.update(propertyId, r.id, toRequest(v))}
        onDelete={(r) => roomsApi.remove(propertyId, r.id)}
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="tabular-nums">
            {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <BulkRoomsDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        propertyId={propertyId}
        roomTypes={roomTypes.filter((x) => x.isActive).map((x) => ({ id: x.id, label: `${x.code} · ${x.name}` }))}
      />
    </div>
  );
}

/** Creates a numeric range of rooms (e.g. 101–130). Floor defaults to the leading digits (101 → 1). */
function BulkRoomsDialog({
  open,
  onOpenChange,
  propertyId,
  roomTypes,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  roomTypes: { id: string; label: string }[];
}) {
  const { t } = useTranslation();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [floor, setFloor] = useState('');
  const [roomTypeId, setRoomTypeId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setFrom('');
      setTo('');
      setFloor('');
      setRoomTypeId(null);
      setError('');
    }
  }, [open]);

  const numbers = useMemo(() => {
    const start = Number(from);
    const end = Number(to);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start <= 0 || end < start) return [];
    if (end - start + 1 > MAX_BULK) return null;
    return Array.from({ length: end - start + 1 }, (_, i) => String(start + i));
  }, [from, to]);

  const create = useOpsMutation({
    mutationFn: (rooms: UpsertRoomRequest[]) => roomsApi.bulkCreate(propertyId, rooms),
    invalidate: [[propertyId, 'rooms'], [propertyId, 'rooms-summary'], ['properties']],
    successMessage: (_, rooms) => t('operations.setup.rooms.bulkCreated', { count: rooms.length }),
    onSuccess: () => onOpenChange(false),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (numbers === null) {
      setError(t('operations.setup.rooms.bulkTooMany', { max: MAX_BULK }));
      return;
    }
    if (numbers.length === 0) {
      setError(t('operations.setup.rooms.bulkInvalid'));
      return;
    }
    create.mutate(
      numbers.map((number) => ({
        number,
        // 101 → floor "1", 1205 → floor "12"; single/two-digit numbers get no floor.
        floor: floor.trim() || (number.length > 2 ? number.slice(0, -2) : null),
        roomTypeId,
        isActive: true,
      }))
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('operations.setup.rooms.bulkTitle')}</DialogTitle>
          <DialogDescription>{t('operations.setup.rooms.bulkDescription')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="bulk-from">{t('operations.setup.rooms.bulkFrom')}</Label>
              <Input id="bulk-from" inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="101" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bulk-to">{t('operations.setup.rooms.bulkTo')}</Label>
              <Input id="bulk-to" inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value)} placeholder="130" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bulk-floor">{t('operations.setup.fields.floor')}</Label>
              <Input
                id="bulk-floor"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                placeholder={t('operations.setup.rooms.bulkFloorAuto')}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t('operations.setup.rooms.roomType')}</Label>
              <Select value={toSelect(roomTypeId)} onValueChange={(v) => setRoomTypeId(fromSelect(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t('operations.setup.none')}</SelectItem>
                  {roomTypes.map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      {x.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            {numbers && numbers.length > 0
              ? t('operations.setup.rooms.bulkPreview', {
                  count: numbers.length,
                  first: numbers[0],
                  last: numbers[numbers.length - 1],
                })
              : numbers === null
                ? t('operations.setup.rooms.bulkTooMany', { max: MAX_BULK })
                : t('operations.setup.rooms.bulkHint')}
          </p>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending || !numbers || numbers.length === 0}>
              {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('operations.setup.rooms.bulkSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
