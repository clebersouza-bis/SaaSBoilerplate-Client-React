import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquare,
  PauseCircle,
  Pencil,
  PlayCircle,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { PhotoStrip } from '../photos/PhotoStrip';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { useConfirmationDialog } from '@/components/providers/ConfirmationDialogProvider';
import { ticketsApi } from '../../api/operations.api';
import {
  TICKET_PRIORITIES,
  TICKET_TYPES,
  type DepartmentDto,
  type TicketActivityDto,
  type TicketDto,
  type TicketPriority,
  type TicketTransition,
  type TicketType,
} from '../../api/types';
import {
  useDepartmentMembers,
  useDepartments,
  useOpsMutation,
  useTicket,
} from '../../hooks/useOperationsQueries';
import { TicketPriorityBadge, TicketStatusBadge } from '../OpsBadges';
import {
  NONE,
  formatDateTime,
  formatRelative,
  fromDateTimeLocal,
  fromSelect,
  toDateTimeLocal,
  toSelect,
} from '../../utils/format';

interface TicketDetailSheetProps {
  propertyId: string;
  ticketId: string | null;
  onClose: () => void;
}

export function TicketDetailSheet({ propertyId, ticketId, onClose }: TicketDetailSheetProps) {
  const { t } = useTranslation();
  const ticketQuery = useTicket(propertyId, ticketId);
  const ticket = ticketQuery.data;

  return (
    <Sheet open={!!ticketId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        {!ticket ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <SheetHeader className="sr-only">
              <SheetTitle>{t('operations.tickets.title')}</SheetTitle>
              <SheetDescription>{t('common.loading')}</SheetDescription>
            </SheetHeader>
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <TicketDetail key={ticket.id} propertyId={propertyId} ticket={ticket} onClose={onClose} />
        )}
      </SheetContent>
    </Sheet>
  );
}

type PendingAction = { action: TicketTransition; noteRequired: boolean } | null;

function TicketDetail({ propertyId, ticket, onClose }: { propertyId: string; ticket: TicketDto; onClose: () => void }) {
  const { t, currentLanguage } = useTranslation();
  const { permissions } = usePermissions();
  const { confirm } = useConfirmationDialog();
  const canUpdate = permissions.includes('tickets.update');
  const canAssign = permissions.includes('tickets.assign');
  const canDelete = permissions.includes('tickets.delete');
  const isClosed = ticket.status === 'Done' || ticket.status === 'Cancelled';

  const departmentsQuery = useDepartments(propertyId);
  const departments = departmentsQuery.data ?? [];

  // Everything that changes a ticket refreshes the queue, the summary and this ticket.
  const scopes = [[propertyId, 'tickets'], [propertyId, 'tickets-summary']];

  const [pending, setPending] = useState<PendingAction>(null);
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState(false);

  const transition = useOpsMutation({
    mutationFn: (v: { action: TicketTransition; note?: string }) =>
      ticketsApi.transition(propertyId, ticket.id, v.action, v.note),
    invalidate: scopes,
    successMessage: (_, v) => t(`operations.tickets.detail.done.${v.action}`),
    onSuccess: () => {
      setPending(null);
      setNote('');
    },
  });

  const runAction = (action: TicketTransition) => {
    // Hold, cancel and reopen need a reason; complete takes an optional note.
    if (action === 'start') {
      transition.mutate({ action });
      return;
    }
    setNoteError(false);
    setNote('');
    setPending({ action, noteRequired: action !== 'complete' });
  };

  const confirmPending = () => {
    if (!pending) return;
    if (pending.noteRequired && !note.trim()) {
      setNoteError(true);
      return;
    }
    transition.mutate({ action: pending.action, note: note.trim() || undefined });
  };

  const remove = useOpsMutation({
    mutationFn: () => ticketsApi.remove(propertyId, ticket.id),
    invalidate: scopes,
    successMessage: t('operations.tickets.detail.deleted'),
    onSuccess: onClose,
  });

  const handleDelete = async () => {
    const ok = await confirm({
      title: t('operations.tickets.detail.deleteTitle', { number: ticket.number }),
      description: t('operations.tickets.detail.deleteDescription'),
      confirmText: t('common.delete'),
    });
    if (ok) remove.mutate(undefined);
  };

  const actions: { action: TicketTransition; icon: typeof PlayCircle; variant?: 'default' | 'outline' }[] = [];
  if (ticket.status === 'Open' || ticket.status === 'OnHold') actions.push({ action: 'start', icon: PlayCircle, variant: 'default' });
  if (ticket.status === 'Open' || ticket.status === 'InProgress') actions.push({ action: 'hold', icon: PauseCircle });
  if (!isClosed) actions.push({ action: 'complete', icon: CheckCircle2, variant: ticket.status === 'InProgress' ? 'default' : 'outline' });
  if (!isClosed) actions.push({ action: 'cancel', icon: Ban });
  if (isClosed) actions.push({ action: 'reopen', icon: RotateCcw });

  const where = ticket.roomNumber
    ? t('operations.tickets.roomLabel', { number: ticket.roomNumber })
    : ticket.locationName;

  return (
    <div className="space-y-6">
      <SheetHeader className="space-y-3 text-left">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-mono">#{ticket.number}</span>
          <span>·</span>
          <span>{t(`operations.enums.ticketType.${ticket.type}`)}</span>
          <span>·</span>
          <span>{t(`operations.enums.ticketSource.${ticket.source}`)}</span>
        </div>
        <SheetTitle className="text-xl leading-tight">{ticket.title}</SheetTitle>
        <SheetDescription asChild>
          <div className="flex flex-wrap items-center gap-2">
            <TicketStatusBadge status={ticket.status} />
            <TicketPriorityBadge priority={ticket.priority} />
            {ticket.isOverdue && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                {t('operations.tickets.overdue')}
              </span>
            )}
            {ticket.reopenCount > 0 && (
              <span className="text-xs text-muted-foreground">
                {t('operations.tickets.detail.reopenCount', { count: ticket.reopenCount })}
              </span>
            )}
          </div>
        </SheetDescription>
      </SheetHeader>

      {canUpdate && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {actions.map(({ action, icon: Icon, variant = 'outline' }) => (
              <Button
                key={action}
                size="sm"
                variant={pending?.action === action ? 'secondary' : variant}
                disabled={transition.isPending}
                onClick={() => runAction(action)}
              >
                <Icon className="mr-1.5 h-4 w-4" />
                {t(`operations.tickets.detail.actions.${action}`)}
              </Button>
            ))}
          </div>
          {pending && (
            <div className="space-y-2 rounded-md border bg-muted/30 p-3">
              <Label htmlFor="transition-note">
                {t(`operations.tickets.detail.notePrompt.${pending.action}`)}
                {!pending.noteRequired && <span className="text-muted-foreground"> ({t('common.optional')})</span>}
              </Label>
              <Textarea
                id="transition-note"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setNoteError(false);
                }}
                rows={2}
                maxLength={2000}
                autoFocus
              />
              {noteError && <p className="text-sm text-destructive">{t('operations.tickets.detail.noteRequired')}</p>}
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
                  {t('common.cancel')}
                </Button>
                <Button size="sm" onClick={confirmPending} disabled={transition.isPending}>
                  {transition.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  {t('common.confirm')}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Detail label={t('operations.tickets.detail.where')} value={where} />
        <Detail label={t('operations.tickets.detail.guest')} value={ticket.guestName} />
        <Detail label={t('operations.tickets.detail.department')} value={ticket.departmentName} />
        <Detail
          label={t('operations.tickets.detail.assignee')}
          value={ticket.assignedToName ?? t('operations.tickets.unassigned')}
        />
        <Detail label={t('operations.tickets.detail.createdAt')} value={formatDateTime(ticket.createdAt, currentLanguage)} />
        <Detail
          label={t('operations.tickets.detail.dueAt')}
          value={
            ticket.dueAt
              ? `${formatDateTime(ticket.dueAt, currentLanguage)} (${formatRelative(ticket.dueAt, currentLanguage)})`
              : null
          }
          danger={ticket.isOverdue}
        />
        {ticket.startedAt && (
          <Detail label={t('operations.tickets.detail.startedAt')} value={formatDateTime(ticket.startedAt, currentLanguage)} />
        )}
        {ticket.completedAt && (
          <Detail
            label={t('operations.tickets.detail.completedAt')}
            value={formatDateTime(ticket.completedAt, currentLanguage)}
          />
        )}
        {ticket.serviceItemName && (
          <Detail label={t('operations.tickets.detail.serviceItem')} value={ticket.serviceItemName} />
        )}
      </dl>

      {ticket.description && (
        <p className="whitespace-pre-wrap rounded-md bg-muted/40 p-3 text-sm">{ticket.description}</p>
      )}
      {ticket.resolutionNote && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="mb-1 font-medium">{t('operations.tickets.detail.resolution')}</div>
          <p className="whitespace-pre-wrap">{ticket.resolutionNote}</p>
        </div>
      )}

      <PhotoStrip
        propertyId={propertyId}
        ownerType="Ticket"
        ownerId={ticket.id}
        canAdd={canUpdate}
        title={t('operations.photos.title')}
      />

      {canAssign && !isClosed && (
        <AssignSection propertyId={propertyId} ticket={ticket} departments={departments} scopes={scopes} />
      )}
      {canUpdate && !isClosed && <EditSection propertyId={propertyId} ticket={ticket} scopes={scopes} />}

      <Separator />

      <Timeline propertyId={propertyId} ticket={ticket} departments={departments} canComment={canUpdate} scopes={scopes} />

      {canDelete && (
        <div className="flex justify-end pt-2">
          <Button variant="ghost" size="sm" className="text-destructive" onClick={handleDelete} disabled={remove.isPending}>
            <Trash2 className="mr-1.5 h-4 w-4" />
            {t('operations.tickets.detail.delete')}
          </Button>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value, danger }: { label: string; value?: string | null; danger?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('font-medium', danger && 'text-red-600 dark:text-red-400')}>{value || '–'}</dd>
    </div>
  );
}

function AssignSection({
  propertyId,
  ticket,
  departments,
  scopes,
}: {
  propertyId: string;
  ticket: TicketDto;
  departments: DepartmentDto[];
  scopes: unknown[][];
}) {
  const { t } = useTranslation();
  const [departmentId, setDepartmentId] = useState(ticket.departmentId);
  const [userId, setUserId] = useState<string | null>(ticket.assignedToUserId ?? null);
  const membersQuery = useDepartmentMembers(propertyId, departmentId);

  // Follow server changes (e.g. someone else reassigned it).
  useEffect(() => {
    setDepartmentId(ticket.departmentId);
    setUserId(ticket.assignedToUserId ?? null);
  }, [ticket.departmentId, ticket.assignedToUserId]);

  const assign = useOpsMutation({
    mutationFn: () => ticketsApi.assign(propertyId, ticket.id, { departmentId, userId }),
    invalidate: scopes,
    successMessage: t('operations.tickets.detail.assigned'),
  });

  const changed = departmentId !== ticket.departmentId || userId !== (ticket.assignedToUserId ?? null);

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">{t('operations.tickets.detail.assignTitle')}</h3>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Select
          value={departmentId}
          onValueChange={(v) => {
            setDepartmentId(v);
            setUserId(null);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {departments
              .filter((d) => d.isActive || d.id === ticket.departmentId)
              .map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <Select value={toSelect(userId)} onValueChange={(v) => setUserId(fromSelect(v))}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{t('operations.tickets.unassigned')}</SelectItem>
            {(membersQuery.data ?? []).map((m) => (
              <SelectItem key={m.userId} value={m.userId}>
                {m.name}
              </SelectItem>
            ))}
            {/* Keep the current assignee visible even if they are not a member. */}
            {userId &&
              departmentId === ticket.departmentId &&
              ticket.assignedToName &&
              !(membersQuery.data ?? []).some((m) => m.userId === userId) && (
                <SelectItem value={userId}>{ticket.assignedToName}</SelectItem>
              )}
          </SelectContent>
        </Select>
        <Button onClick={() => assign.mutate(undefined)} disabled={!changed || assign.isPending}>
          {assign.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
          {t('operations.tickets.detail.assign')}
        </Button>
      </div>
    </div>
  );
}

function EditSection({ propertyId, ticket, scopes }: { propertyId: string; ticket: TicketDto; scopes: unknown[][] }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(ticket.title);
  const [description, setDescription] = useState(ticket.description ?? '');
  const [type, setType] = useState<TicketType>(ticket.type);
  const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
  const [dueAt, setDueAt] = useState(toDateTimeLocal(ticket.dueAt));

  const startEditing = () => {
    setTitle(ticket.title);
    setDescription(ticket.description ?? '');
    setType(ticket.type);
    setPriority(ticket.priority);
    setDueAt(toDateTimeLocal(ticket.dueAt));
    setEditing(true);
  };

  const update = useOpsMutation({
    mutationFn: () =>
      ticketsApi.update(propertyId, ticket.id, {
        title: title.trim(),
        description: description.trim() || null,
        type,
        priority,
        roomId: ticket.roomId ?? null,
        locationId: ticket.locationId ?? null,
        dueAt: fromDateTimeLocal(dueAt),
        // Optimistic concurrency: the server answers 409 if someone changed it meanwhile.
        version: ticket.version,
      }),
    invalidate: scopes,
    successMessage: t('operations.tickets.detail.updated'),
    onSuccess: () => setEditing(false),
  });

  if (!editing) {
    return (
      <Button variant="outline" size="sm" onClick={startEditing}>
        <Pencil className="mr-1.5 h-4 w-4" />
        {t('operations.tickets.detail.edit')}
      </Button>
    );
  }

  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="space-y-1.5">
        <Label htmlFor="edit-title">{t('operations.tickets.create.titleField')}</Label>
        <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="edit-description">{t('operations.tickets.create.descriptionField')}</Label>
        <Textarea
          id="edit-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={4000}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>{t('operations.tickets.create.type')}</Label>
          <Select value={type} onValueChange={(v) => setType(v as TicketType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TICKET_TYPES.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`operations.enums.ticketType.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t('operations.tickets.create.priority')}</Label>
          <Select value={priority} onValueChange={(v) => setPriority(v as TicketPriority)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TICKET_PRIORITIES.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`operations.enums.ticketPriority.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edit-due">{t('operations.tickets.create.dueAt')}</Label>
          <Input id="edit-due" type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
          {t('common.cancel')}
        </Button>
        <Button size="sm" onClick={() => update.mutate(undefined)} disabled={!title.trim() || update.isPending}>
          {update.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
          {t('common.save')}
        </Button>
      </div>
    </div>
  );
}

function Timeline({
  propertyId,
  ticket,
  departments,
  canComment,
  scopes,
}: {
  propertyId: string;
  ticket: TicketDto;
  departments: DepartmentDto[];
  canComment: boolean;
  scopes: unknown[][];
}) {
  const { t, currentLanguage } = useTranslation();
  const [message, setMessage] = useState('');
  const [isInternal, setIsInternal] = useState(true);

  const comment = useOpsMutation({
    mutationFn: () => ticketsApi.comment(propertyId, ticket.id, message.trim(), isInternal),
    invalidate: scopes,
    onSuccess: () => setMessage(''),
  });

  const describe = (a: TicketActivityDto): string => {
    const actor = a.actorName ?? t('operations.tickets.timeline.system');
    switch (a.type) {
      case 'Created':
        return t('operations.tickets.timeline.created', { actor });
      case 'StatusChanged':
        return t('operations.tickets.timeline.statusChanged', {
          actor,
          from: a.fromValue ? t(`operations.enums.ticketStatus.${a.fromValue}`) : '–',
          to: a.toValue ? t(`operations.enums.ticketStatus.${a.toValue}`) : '–',
        });
      case 'PriorityChanged':
        return t('operations.tickets.timeline.priorityChanged', {
          actor,
          from: a.fromValue ? t(`operations.enums.ticketPriority.${a.fromValue}`) : '–',
          to: a.toValue ? t(`operations.enums.ticketPriority.${a.toValue}`) : '–',
        });
      case 'DueDateChanged':
        return a.toValue
          ? t('operations.tickets.timeline.dueChanged', { actor, to: formatDateTime(a.toValue, currentLanguage) })
          : t('operations.tickets.timeline.dueCleared', { actor });
      case 'Assigned': {
        // toValue is "departmentId:userId" (userId may be empty).
        const [deptId, userId] = (a.toValue ?? '').split(':');
        const dept = departments.find((d) => d.id === deptId)?.name ?? '–';
        const user = userId && userId === ticket.assignedToUserId ? ticket.assignedToName : null;
        return user
          ? t('operations.tickets.timeline.assignedToUser', { actor, department: dept, user })
          : t('operations.tickets.timeline.assigned', { actor, department: dept });
      }
      case 'DetailsUpdated':
        return t('operations.tickets.timeline.detailsUpdated', { actor });
      case 'SlaBreached':
        return t('operations.tickets.timeline.slaBreached');
      case 'Escalated':
        return t('operations.tickets.timeline.escalated', {
          to: a.toValue ? t(`operations.enums.ticketPriority.${a.toValue}`) : '–',
        });
      case 'Comment':
        return actor;
      default:
        return actor;
    }
  };

  const activities = [...ticket.activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <MessageSquare className="h-4 w-4" />
        {t('operations.tickets.timeline.title')}
      </h3>

      {canComment && (
        <div className="space-y-2">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t('operations.tickets.timeline.commentPlaceholder')}
            rows={2}
            maxLength={2000}
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={isInternal} onCheckedChange={setIsInternal} />
              {t('operations.tickets.timeline.internal')}
            </label>
            <Button size="sm" onClick={() => comment.mutate(undefined)} disabled={!message.trim() || comment.isPending}>
              {comment.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              {t('operations.tickets.timeline.addComment')}
            </Button>
          </div>
        </div>
      )}

      <ol className="space-y-3">
        {activities.map((a) => (
          <li key={a.id} className="flex gap-3">
            <span
              className={cn(
                'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                a.type === 'Comment' ? 'bg-primary' : 'bg-muted-foreground/40'
              )}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                <span className={cn(a.type === 'Comment' && 'font-medium')}>{describe(a)}</span>
                {a.isInternal && a.type === 'Comment' && (
                  <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
                    <Lock className="h-3 w-3" />
                    {t('operations.tickets.timeline.internalBadge')}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">{formatRelative(a.createdAt, currentLanguage)}</span>
              </div>
              {a.message && <p className="mt-0.5 whitespace-pre-wrap text-sm text-muted-foreground">{a.message}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
