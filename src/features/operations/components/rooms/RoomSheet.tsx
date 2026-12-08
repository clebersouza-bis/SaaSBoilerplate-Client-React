import { useEffect, useState } from 'react';
import { BellOff, Loader2, Plus, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { roomsApi } from '../../api/operations.api';
import {
  ROOM_HOUSEKEEPING_STATUSES,
  ROOM_OCCUPANCY_STATUSES,
  type RoomDto,
  type RoomOccupancyStatus,
} from '../../api/types';
import { useOpsMutation, useTickets } from '../../hooks/useOperationsQueries';
import { HousekeepingBadge, TicketPriorityBadge, TicketStatusBadge } from '../OpsBadges';
import { TicketCreateDialog } from '../tickets/TicketCreateDialog';
import { TicketDetailSheet } from '../tickets/TicketDetailSheet';
import { HOUSEKEEPING_STYLES, formatRelative } from '../../utils/format';

interface RoomSheetProps {
  propertyId: string;
  room: RoomDto | null;
  onClose: () => void;
}

export function RoomSheet({ propertyId, room, onClose }: RoomSheetProps) {
  const { t } = useTranslation();
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);

  return (
    <>
      <Sheet open={!!room} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          {room ? (
            <RoomDetail
              key={room.id}
              propertyId={propertyId}
              room={room}
              onNewTicket={() => setTicketOpen(true)}
              onOpenTicket={setTicketId}
            />
          ) : (
            <SheetHeader className="sr-only">
              <SheetTitle>{t('operations.rooms.title')}</SheetTitle>
              <SheetDescription />
            </SheetHeader>
          )}
        </SheetContent>
      </Sheet>
      {room && (
        <TicketCreateDialog
          open={ticketOpen}
          onOpenChange={setTicketOpen}
          propertyId={propertyId}
          initialRoom={{ id: room.id, number: room.number }}
          onCreated={setTicketId}
        />
      )}
      <TicketDetailSheet propertyId={propertyId} ticketId={ticketId} onClose={() => setTicketId(null)} />
    </>
  );
}

function RoomDetail({
  propertyId,
  room,
  onNewTicket,
  onOpenTicket,
}: {
  propertyId: string;
  room: RoomDto;
  onNewTicket: () => void;
  onOpenTicket: (id: string) => void;
}) {
  const { t, currentLanguage } = useTranslation();
  const { permissions } = usePermissions();
  const canChange = permissions.includes('rooms.status');
  const canCreateTicket = permissions.includes('tickets.create');
  const canReadTickets = permissions.includes('tickets.read');

  const scopes = [[propertyId, 'rooms'], [propertyId, 'rooms-summary']];
  const updated = t('operations.rooms.sheet.updated', { number: room.number });

  const housekeeping = useOpsMutation({
    mutationFn: (status: RoomDto['housekeepingStatus']) => roomsApi.setHousekeeping(propertyId, room.id, status),
    invalidate: scopes,
    successMessage: updated,
  });
  const occupancy = useOpsMutation({
    mutationFn: (status: RoomOccupancyStatus) => roomsApi.setOccupancy(propertyId, room.id, status),
    invalidate: scopes,
    successMessage: updated,
  });
  const dnd = useOpsMutation({
    mutationFn: (value: boolean) => roomsApi.setDoNotDisturb(propertyId, room.id, value),
    invalidate: scopes,
    successMessage: updated,
  });

  // Availability is edited as a small form because blocking a room requires a reason.
  const [outOfOrder, setOutOfOrder] = useState(room.isOutOfOrder);
  const [outOfService, setOutOfService] = useState(room.isOutOfService);
  const [reason, setReason] = useState(room.outOfOrderReason ?? '');
  const [reasonError, setReasonError] = useState(false);

  useEffect(() => {
    setOutOfOrder(room.isOutOfOrder);
    setOutOfService(room.isOutOfService);
    setReason(room.outOfOrderReason ?? '');
  }, [room.isOutOfOrder, room.isOutOfService, room.outOfOrderReason]);

  const availability = useOpsMutation({
    mutationFn: () =>
      roomsApi.setAvailability(propertyId, room.id, {
        isOutOfOrder: outOfOrder,
        isOutOfService: outOfService,
        reason: outOfOrder || outOfService ? reason.trim() : null,
      }),
    invalidate: scopes,
    successMessage: updated,
  });

  const availabilityChanged =
    outOfOrder !== room.isOutOfOrder ||
    outOfService !== room.isOutOfService ||
    ((outOfOrder || outOfService) && reason.trim() !== (room.outOfOrderReason ?? ''));

  const saveAvailability = () => {
    if ((outOfOrder || outOfService) && !reason.trim()) {
      setReasonError(true);
      return;
    }
    setReasonError(false);
    availability.mutate(undefined);
  };

  const ticketsQuery = useTickets(canReadTickets ? propertyId : null, {
    roomId: room.id,
    activeOnly: true,
    pageSize: 10,
    sort: 'priority',
  });
  const openTickets = ticketsQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <SheetHeader className="space-y-2 text-left">
        <SheetTitle className="text-2xl">{t('operations.tickets.roomLabel', { number: room.number })}</SheetTitle>
        <SheetDescription asChild>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <HousekeepingBadge status={room.housekeepingStatus} />
            <span>{t(`operations.enums.occupancy.${room.occupancyStatus}`)}</span>
            {room.roomTypeName && <span>· {room.roomTypeName}</span>}
            {room.floor && <span>· {t('operations.rooms.floorLabel', { floor: room.floor })}</span>}
          </div>
        </SheetDescription>
        {room.statusChangedAt && (
          <p className="text-xs text-muted-foreground">
            {t('operations.rooms.sheet.changedAt', { when: formatRelative(room.statusChangedAt, currentLanguage) })}
          </p>
        )}
      </SheetHeader>

      <div className="space-y-2">
        <Label>{t('operations.rooms.sheet.housekeeping')}</Label>
        <div className="grid grid-cols-2 gap-2">
          {ROOM_HOUSEKEEPING_STATUSES.map((status) => {
            const current = room.housekeepingStatus === status;
            return (
              <Button
                key={status}
                variant="outline"
                disabled={!canChange || housekeeping.isPending}
                onClick={() => !current && housekeeping.mutate(status)}
                className={cn('justify-start', current && 'border-2 font-semibold', current && HOUSEKEEPING_STYLES[status].tile)}
              >
                <span className={cn('mr-2 h-2.5 w-2.5 rounded-full', HOUSEKEEPING_STYLES[status].dot)} />
                {t(`operations.enums.housekeeping.${status}`)}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>{t('operations.rooms.sheet.occupancy')}</Label>
          <Select
            value={room.occupancyStatus}
            onValueChange={(v) => occupancy.mutate(v as RoomOccupancyStatus)}
            disabled={!canChange || occupancy.isPending}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROOM_OCCUPANCY_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {t(`operations.enums.occupancy.${status}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label className="flex items-center gap-1.5">
            <BellOff className="h-4 w-4" />
            {t('operations.rooms.summary.doNotDisturb')}
          </Label>
          <div className="flex h-10 items-center">
            <Switch
              checked={room.doNotDisturb}
              disabled={!canChange || dnd.isPending}
              onCheckedChange={(value) => dnd.mutate(value)}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-md border p-3">
        <Label className="flex items-center gap-1.5">
          <Wrench className="h-4 w-4" />
          {t('operations.rooms.sheet.availability')}
        </Label>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={outOfOrder} onCheckedChange={setOutOfOrder} disabled={!canChange} />
            {t('operations.rooms.sheet.outOfOrder')}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={outOfService} onCheckedChange={setOutOfService} disabled={!canChange} />
            {t('operations.rooms.sheet.outOfService')}
          </label>
        </div>
        {(outOfOrder || outOfService) && (
          <div className="space-y-1.5">
            <Textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError(false);
              }}
              placeholder={t('operations.rooms.sheet.reason')}
              rows={2}
              maxLength={500}
              disabled={!canChange}
            />
            {reasonError && <p className="text-sm text-destructive">{t('operations.rooms.sheet.reasonRequired')}</p>}
          </div>
        )}
        {canChange && availabilityChanged && (
          <div className="flex justify-end">
            <Button size="sm" onClick={saveAvailability} disabled={availability.isPending}>
              {availability.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              {t('common.save')}
            </Button>
          </div>
        )}
      </div>

      {canReadTickets && (
        <>
          <Separator />
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t('operations.rooms.sheet.openTickets')}</h3>
              {canCreateTicket && (
                <Button size="sm" variant="outline" onClick={onNewTicket}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  {t('operations.tickets.new')}
                </Button>
              )}
            </div>
            {openTickets.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('operations.rooms.sheet.noOpenTickets')}</p>
            ) : (
              <ul className="space-y-2">
                {openTickets.map((ticket) => (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => onOpenTicket(ticket.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-md border p-2 text-left text-sm hover:bg-accent"
                    >
                      <span className="min-w-0">
                        <span className="mr-2 font-mono text-xs text-muted-foreground">#{ticket.number}</span>
                        <span className="font-medium">{ticket.title}</span>
                      </span>
                      <span className="flex shrink-0 gap-1">
                        <TicketPriorityBadge priority={ticket.priority} />
                        <TicketStatusBadge status={ticket.status} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
