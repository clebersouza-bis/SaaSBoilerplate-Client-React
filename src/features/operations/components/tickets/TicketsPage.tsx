import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  ClipboardList,
  Loader2,
  PauseCircle,
  Plus,
  Search,
  UserX,
} from 'lucide-react';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { OpsPageHeader, PropertyGate } from '../PropertyGate';
import { StatCard } from '../StatCard';
import { TicketPriorityBadge, TicketStatusBadge } from '../OpsBadges';
import { TicketCreateDialog } from './TicketCreateDialog';
import { TicketDetailSheet } from './TicketDetailSheet';
import { useDeepLink } from '../../hooks/useDeepLink';
import { useDepartments, useTicketSummary, useTickets } from '../../hooks/useOperationsQueries';
import type { ListTicketsParams, PropertyDto, TicketSort } from '../../api/types';
import { NONE, formatRelative, fromSelect } from '../../utils/format';

const PAGE_SIZE = 25;

type View = 'active' | 'all' | 'Open' | 'InProgress' | 'OnHold' | 'Done' | 'Cancelled';
type QuickFilter = 'none' | 'mine' | 'unassigned' | 'overdue';

export function TicketsPage() {
  return (
    <div className="space-y-6">
      <PropertyGate>{(property) => <TicketsBoard property={property} />}</PropertyGate>
    </div>
  );
}

function TicketsBoard({ property }: { property: PropertyDto }) {
  const { t, currentLanguage } = useTranslation();
  const { permissions } = usePermissions();
  const canCreate = permissions.includes('tickets.create');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<View>('active');
  const [quick, setQuick] = useState<QuickFilter>('none');
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [sort, setSort] = useState<TicketSort>('priority');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const linkedTicketId = useDeepLink('ticket');
  const [selectedId, setSelectedId] = useState<string | null>(linkedTicketId);
  useEffect(() => {
    if (linkedTicketId) setSelectedId(linkedTicketId);
  }, [linkedTicketId]);

  // Debounce the search box so typing does not fire one request per key.
  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [search, view, quick, departmentId, sort, property.id]);

  const params: ListTicketsParams = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      search: search || undefined,
      activeOnly: view === 'active' ? true : undefined,
      status: view !== 'active' && view !== 'all' ? view : undefined,
      departmentId: departmentId ?? undefined,
      mine: quick === 'mine' ? true : undefined,
      unassigned: quick === 'unassigned' ? true : undefined,
      overdue: quick === 'overdue' ? true : undefined,
      sort,
    }),
    [page, search, view, departmentId, quick, sort]
  );

  const ticketsQuery = useTickets(property.id, params);
  const summaryQuery = useTicketSummary(property.id);
  const departmentsQuery = useDepartments(property.id);

  const summary = summaryQuery.data;
  const tickets = ticketsQuery.data?.items ?? [];
  const total = ticketsQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Summary tiles double as quick filters (click again to clear).
  const applyTile = (nextView: View, nextQuick: QuickFilter = 'none') => {
    const same = view === nextView && quick === nextQuick;
    setView(same ? 'active' : nextView);
    setQuick(same ? 'none' : nextQuick);
  };

  return (
    <>
      <OpsPageHeader
        title={t('operations.tickets.title')}
        subtitle={t('operations.tickets.subtitle')}
        icon={ClipboardList}
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              {t('operations.tickets.new')}
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label={t('operations.tickets.summary.open')}
          value={summary?.open}
          icon={CircleDot}
          tone="info"
          active={view === 'Open' && quick === 'none'}
          onClick={() => applyTile('Open')}
        />
        <StatCard
          label={t('operations.tickets.summary.inProgress')}
          value={summary?.inProgress}
          icon={Loader2}
          tone="warning"
          active={view === 'InProgress' && quick === 'none'}
          onClick={() => applyTile('InProgress')}
        />
        <StatCard
          label={t('operations.tickets.summary.onHold')}
          value={summary?.onHold}
          icon={PauseCircle}
          tone="muted"
          active={view === 'OnHold' && quick === 'none'}
          onClick={() => applyTile('OnHold')}
        />
        <StatCard
          label={t('operations.tickets.summary.overdue')}
          value={summary?.overdue}
          icon={AlertTriangle}
          tone="danger"
          active={quick === 'overdue'}
          onClick={() => applyTile('active', 'overdue')}
        />
        <StatCard
          label={t('operations.tickets.summary.unassigned')}
          value={summary?.unassigned}
          icon={UserX}
          tone="warning"
          active={quick === 'unassigned'}
          onClick={() => applyTile('active', 'unassigned')}
        />
        <StatCard
          label={t('operations.tickets.summary.completedToday')}
          value={summary?.completedToday}
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('operations.tickets.filters.search')}
                className="pl-9"
              />
            </div>
            <Select value={view} onValueChange={(v) => setView(v as View)}>
              <SelectTrigger className="lg:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">{t('operations.tickets.filters.active')}</SelectItem>
                <SelectItem value="all">{t('operations.tickets.filters.all')}</SelectItem>
                {(['Open', 'InProgress', 'OnHold', 'Done', 'Cancelled'] as const).map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`operations.enums.ticketStatus.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={departmentId ?? NONE} onValueChange={(v) => setDepartmentId(fromSelect(v))}>
              <SelectTrigger className="lg:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t('operations.tickets.filters.allDepartments')}</SelectItem>
                {(departmentsQuery.data ?? []).map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as TicketSort)}>
              <SelectTrigger className="lg:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['priority', 'due', 'created'] as const).map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`operations.tickets.filters.sort.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['mine', 'unassigned', 'overdue'] as const).map((q) => (
              <Button
                key={q}
                size="sm"
                variant={quick === q ? 'default' : 'outline'}
                onClick={() => setQuick(quick === q ? 'none' : q)}
              >
                {t(`operations.tickets.filters.${q}`)}
              </Button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">#</TableHead>
                  <TableHead>{t('operations.tickets.columns.title')}</TableHead>
                  <TableHead className="hidden md:table-cell">{t('operations.tickets.columns.department')}</TableHead>
                  <TableHead>{t('operations.tickets.columns.status')}</TableHead>
                  <TableHead>{t('operations.tickets.columns.priority')}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t('operations.tickets.columns.due')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ticketsQuery.isLoading && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    </TableCell>
                  </TableRow>
                )}
                {!ticketsQuery.isLoading && tickets.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                      {t('operations.tickets.empty')}
                    </TableCell>
                  </TableRow>
                )}
                {tickets.map((ticket) => {
                  const where = ticket.roomNumber
                    ? t('operations.tickets.roomLabel', { number: ticket.roomNumber })
                    : ticket.locationName;
                  return (
                    <TableRow
                      key={ticket.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedId(ticket.id)}
                    >
                      <TableCell className="font-mono text-sm text-muted-foreground">#{ticket.number}</TableCell>
                      <TableCell>
                        <div className="font-medium">{ticket.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {[where, ticket.guestName, t(`operations.enums.ticketType.${ticket.type}`)]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="text-sm">{ticket.departmentName}</div>
                        <div className="text-xs text-muted-foreground">
                          {ticket.assignedToName ?? t('operations.tickets.unassigned')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <TicketStatusBadge status={ticket.status} />
                      </TableCell>
                      <TableCell>
                        <TicketPriorityBadge priority={ticket.priority} />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {ticket.dueAt ? (
                          <span
                            className={cn(
                              'text-sm',
                              ticket.isOverdue ? 'font-semibold text-red-600 dark:text-red-400' : 'text-muted-foreground'
                            )}
                          >
                            {ticket.isOverdue && <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />}
                            {formatRelative(ticket.dueAt, currentLanguage)}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">–</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{t('operations.tickets.totalCount', { count: total })}</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                aria-label={t('common.previous')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="tabular-nums">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                aria-label={t('common.next')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {canCreate && (
        <TicketCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          propertyId={property.id}
          onCreated={(id) => setSelectedId(id)}
        />
      )}
      <TicketDetailSheet
        propertyId={property.id}
        ticketId={selectedId}
        onClose={() => setSelectedId(null)}
      />
    </>
  );
}
