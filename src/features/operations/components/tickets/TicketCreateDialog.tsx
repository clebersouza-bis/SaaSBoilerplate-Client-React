import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { ticketsApi } from '../../api/operations.api';
import {
  TICKET_PRIORITIES,
  TICKET_TYPES,
  type CreateTicketRequest,
  type TicketPriority,
  type TicketSource,
  type TicketType,
} from '../../api/types';
import {
  useDepartmentMembers,
  useDepartments,
  useLocations,
  useOpsMutation,
  useServiceItems,
} from '../../hooks/useOperationsQueries';
import { NONE, fromDateTimeLocal, fromSelect, toSelect } from '../../utils/format';
import { RoomPicker } from '../RoomPicker';

interface TicketCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  /** Pre-selected room, e.g. when opened from the room board. */
  initialRoom?: { id: string; number: string } | null;
  onCreated?: (ticketId: string) => void;
}

const MANUAL_SOURCES: TicketSource[] = ['Staff', 'Phone', 'GuestMessaging', 'Inspection'];

interface FormState {
  serviceItemId: string | null;
  title: string;
  description: string;
  type: TicketType;
  priority: TicketPriority;
  departmentId: string | null;
  assignedToUserId: string | null;
  room: { id: string; number: string } | null;
  locationId: string | null;
  source: TicketSource;
  dueAt: string;
}

const emptyForm = (room: FormState['room'] = null): FormState => ({
  serviceItemId: null,
  title: '',
  description: '',
  type: 'GuestRequest',
  priority: 'Normal',
  departmentId: null,
  assignedToUserId: null,
  room,
  locationId: null,
  source: 'Staff',
  dueAt: '',
});

export function TicketCreateDialog({ open, onOpenChange, propertyId, initialRoom, onCreated }: TicketCreateDialogProps) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const canAssign = permissions.includes('tickets.assign');

  const [form, setForm] = useState<FormState>(() => emptyForm(initialRoom));
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fresh form every time the dialog opens. The room comes from a ref so a new object
  // identity from the parent does not wipe what the user is typing.
  const initialRoomRef = useRef(initialRoom);
  initialRoomRef.current = initialRoom;
  const initialRoomId = initialRoom?.id ?? null;
  useEffect(() => {
    if (open) {
      setForm(emptyForm(initialRoomRef.current ?? null));
      setErrors({});
    }
  }, [open, initialRoomId]);

  const serviceItemsQuery = useServiceItems(open ? propertyId : null);
  const departmentsQuery = useDepartments(open ? propertyId : null);
  const locationsQuery = useLocations(open ? propertyId : null);
  const membersQuery = useDepartmentMembers(open && canAssign ? propertyId : null, form.departmentId);

  const serviceItems = useMemo(
    () => (serviceItemsQuery.data ?? []).filter((s) => s.isActive),
    [serviceItemsQuery.data]
  );
  const departments = (departmentsQuery.data ?? []).filter((d) => d.isActive);
  const locations = (locationsQuery.data ?? []).filter((l) => l.isActive);
  const selectedService = serviceItems.find((s) => s.id === form.serviceItemId) ?? null;

  const set = <K extends keyof FormState>(field: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  // Picking a catalog item pre-fills its defaults; the user can still override them.
  const pickService = (id: string | null) => {
    const item = serviceItems.find((s) => s.id === id);
    setForm((prev) => ({
      ...prev,
      serviceItemId: id,
      ...(item
        ? {
            title: prev.title || item.name,
            type: item.ticketType,
            priority: item.defaultPriority,
            departmentId: item.departmentId,
            assignedToUserId: null,
          }
        : {}),
    }));
  };

  const mutation = useOpsMutation({
    mutationFn: (body: CreateTicketRequest) => ticketsApi.create(propertyId, body),
    invalidate: [[propertyId, 'tickets'], [propertyId, 'tickets-summary']],
    successMessage: (result) => t('operations.tickets.create.created', { number: result.number }),
    onSuccess: (result) => {
      onOpenChange(false);
      onCreated?.(result.id);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.serviceItemId && !form.title.trim()) nextErrors.title = t('operations.tickets.create.titleRequired');
    if (!form.serviceItemId && !form.departmentId) {
      nextErrors.departmentId = t('operations.tickets.create.departmentRequired');
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    mutation.mutate({
      serviceItemId: form.serviceItemId,
      title: form.title.trim() || null,
      description: form.description.trim() || null,
      type: form.type,
      priority: form.priority,
      source: form.source,
      departmentId: form.departmentId,
      assignedToUserId: form.assignedToUserId,
      roomId: form.room?.id ?? null,
      locationId: form.room ? null : form.locationId,
      dueAt: fromDateTimeLocal(form.dueAt),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('operations.tickets.create.title')}</DialogTitle>
          <DialogDescription>{t('operations.tickets.create.description')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>{t('operations.tickets.create.serviceItem')}</Label>
            <Select value={toSelect(form.serviceItemId)} onValueChange={(v) => pickService(fromSelect(v))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t('operations.tickets.create.serviceItemNone')}</SelectItem>
                {serviceItems.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                    {s.slaMinutes ? ` · ${t('operations.tickets.create.slaShort', { minutes: s.slaMinutes })}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedService && (
              <p className="text-xs text-muted-foreground">
                {t('operations.tickets.create.serviceItemHint', { department: selectedService.departmentName })}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="ticket-title">{t('operations.tickets.create.titleField')}</Label>
            <Input
              id="ticket-title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              maxLength={200}
              placeholder={selectedService?.name}
            />
            {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="ticket-description">{t('operations.tickets.create.descriptionField')}</Label>
            <Textarea
              id="ticket-description"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={3}
              maxLength={4000}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ticket-room">{t('operations.tickets.create.room')}</Label>
              <RoomPicker
                id="ticket-room"
                propertyId={propertyId}
                value={form.room}
                onChange={(room) => set('room', room)}
              />
            </div>
            <div className="space-y-2">
              <Label>{t('operations.tickets.create.location')}</Label>
              <Select
                value={toSelect(form.locationId)}
                onValueChange={(v) => set('locationId', fromSelect(v))}
                disabled={!!form.room}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t('operations.tickets.create.locationNone')}</SelectItem>
                  {locations.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t('operations.tickets.create.department')}</Label>
              <Select
                // "" shows the placeholder; there is no "none" option for the department.
                value={form.departmentId ?? ''}
                onValueChange={(v) => setForm((prev) => ({ ...prev, departmentId: v || null, assignedToUserId: null }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('operations.tickets.create.departmentPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.departmentId && <p className="text-sm text-destructive">{errors.departmentId}</p>}
            </div>
            {canAssign && (
              <div className="space-y-2">
                <Label>{t('operations.tickets.create.assignee')}</Label>
                <Select
                  value={toSelect(form.assignedToUserId)}
                  onValueChange={(v) => set('assignedToUserId', fromSelect(v))}
                  disabled={!form.departmentId}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>{t('operations.tickets.create.assigneeNone')}</SelectItem>
                    {(membersQuery.data ?? []).map((m) => (
                      <SelectItem key={m.userId} value={m.userId}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>{t('operations.tickets.create.type')}</Label>
              <Select value={form.type} onValueChange={(v) => set('type', v as TicketType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TICKET_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(`operations.enums.ticketType.${type}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('operations.tickets.create.priority')}</Label>
              <Select value={form.priority} onValueChange={(v) => set('priority', v as TicketPriority)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TICKET_PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {t(`operations.enums.ticketPriority.${priority}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t('operations.tickets.create.source')}</Label>
              <Select value={form.source} onValueChange={(v) => set('source', v as TicketSource)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MANUAL_SOURCES.map((source) => (
                    <SelectItem key={source} value={source}>
                      {t(`operations.enums.ticketSource.${source}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ticket-due">{t('operations.tickets.create.dueAt')}</Label>
              <Input
                id="ticket-due"
                type="datetime-local"
                value={form.dueAt}
                onChange={(e) => set('dueAt', e.target.value)}
              />
              {selectedService?.slaMinutes && !form.dueAt && (
                <p className="text-xs text-muted-foreground">
                  {t('operations.tickets.create.slaHint', { minutes: selectedService.slaMinutes })}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('operations.tickets.create.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
