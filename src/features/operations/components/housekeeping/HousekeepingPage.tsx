import { useEffect, useMemo, useState } from 'react';
import {
  Brush,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Star,
  UserX,
  Wand2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { usePermissions } from '@/features/auth/hooks/usePermissions';
import { OpsPageHeader, PropertyGate } from '../PropertyGate';
import { StatCard } from '../StatCard';
import type { HousekeepingBoardDto, HousekeepingTaskDto, HousekeepingTaskStatus, PropertyDto } from '../../api/types';
import {
  useAssignHousekeepingTask,
  useGeneratePlan,
  useHousekeepingAttendants,
  useHousekeepingBoard,
  useMyHousekeepingTasks,
} from '../../hooks/useHousekeeping';
import { NONE, fromSelect } from '../../utils/format';
import { AutoAssignDialog } from './AutoAssignDialog';
import { HousekeepingTaskCard } from './HousekeepingTaskCard';
import { useDeepLink } from '../../hooks/useDeepLink';
import { CLEANING_TYPE_STYLES, HK_TASK_STATUS_STYLES, formatMinutes } from './housekeeping-styles';

type Tab = 'plan' | 'mine' | 'inspection';

export function HousekeepingPage() {
  return (
    <div className="space-y-6">
      <PropertyGate>{(property) => <Housekeeping property={property} />}</PropertyGate>
    </div>
  );
}

function Housekeeping({ property }: { property: PropertyDto }) {
  const { t } = useTranslation();
  const { permissions } = usePermissions();
  const canPlan = permissions.includes('housekeeping.plan');
  const canClean = permissions.includes('housekeeping.clean');
  const canInspect = permissions.includes('housekeeping.inspect');

  // Supervisors land on the plan; attendants on their own route.
  const [tab, setTab] = useState<Tab>(canPlan || !canClean ? 'plan' : 'mine');

  const boardQuery = useHousekeepingBoard(property.id);
  const board = boardQuery.data;
  const awaitingInspection = board?.totals.cleaned ?? 0;

  // Opened from a notification: go to the tab where that room is.
  const linkedTaskId = useDeepLink('task');
  const [linkHandled, setLinkHandled] = useState(false);
  useEffect(() => {
    if (!linkedTaskId || linkHandled || !board) return;
    const linked = board.tasks.find((x) => x.id === linkedTaskId);
    if (linked?.status === 'Cleaned' && canInspect) setTab('inspection');
    else if (canClean) setTab('mine');
    setLinkHandled(true);
  }, [board, canClean, canInspect, linkHandled, linkedTaskId]);

  return (
    <>
      <OpsPageHeader
        title={t('operations.housekeeping.title')}
        subtitle={board ? t('operations.housekeeping.subtitle', { date: formatBusinessDate(board.businessDate) }) : undefined}
        icon={Sparkles}
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList>
          <TabsTrigger value="plan">{t('operations.housekeeping.tabs.plan')}</TabsTrigger>
          {canClean && <TabsTrigger value="mine">{t('operations.housekeeping.tabs.mine')}</TabsTrigger>}
          {canInspect && (
            <TabsTrigger value="inspection" className="gap-2">
              {t('operations.housekeeping.tabs.inspection')}
              {awaitingInspection > 0 && <Badge className="h-5 px-1.5">{awaitingInspection}</Badge>}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="plan" className="space-y-6 pt-4">
          <PlanTab property={property} board={board} loading={boardQuery.isLoading} canPlan={canPlan} />
        </TabsContent>
        {canClean && (
          <TabsContent value="mine" className="pt-4">
            <MyRouteTab propertyId={property.id} canInspect={canInspect} linkedTaskId={linkedTaskId} />
          </TabsContent>
        )}
        {canInspect && (
          <TabsContent value="inspection" className="pt-4">
            <InspectionTab propertyId={property.id} tasks={board?.tasks ?? []} canClean={canClean} linkedTaskId={linkedTaskId} />
          </TabsContent>
        )}
      </Tabs>
    </>
  );
}

/** "2026-12-03" -> local long date, without shifting the day through UTC. */
function formatBusinessDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

// ------------------------------------------------------------------ plan

function PlanTab({
  property,
  board,
  loading,
  canPlan,
}: {
  property: PropertyDto;
  board: HousekeepingBoardDto | undefined;
  loading: boolean;
  canPlan: boolean;
}) {
  const { t } = useTranslation();
  const [assignOpen, setAssignOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<HousekeepingTaskStatus | 'unassigned' | null>(null);
  const generate = useGeneratePlan(property.id, (created, updated) =>
    t('operations.housekeeping.generated', { created, updated })
  );

  const tasks = useMemo(() => board?.tasks ?? [], [board]);
  const visible = useMemo(
    () =>
      tasks.filter((task) =>
        statusFilter === null
          ? true
          : statusFilter === 'unassigned'
          ? task.assignedToUserId === null && (task.status === 'Pending' || task.status === 'InProgress')
          : task.status === statusFilter
      ),
    [tasks, statusFilter]
  );

  if (loading || !board) {
    return (
      <div className="flex h-40 items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        {t('common.loading')}
      </div>
    );
  }

  const isToday = board.businessDate === board.today;
  const totals = board.totals;
  const toggle = (f: typeof statusFilter) => setStatusFilter((current) => (current === f ? null : f));

  return (
    <>
      {canPlan && isToday && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => generate.mutate(undefined)} disabled={generate.isPending} variant={totals.total === 0 ? 'default' : 'outline'}>
            {generate.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            {totals.total === 0 ? t('operations.housekeeping.generate') : t('operations.housekeeping.regenerate')}
          </Button>
          {totals.total > 0 && (
            <Button onClick={() => setAssignOpen(true)} variant={totals.unassigned > 0 ? 'default' : 'outline'}>
              <Wand2 className="mr-2 h-4 w-4" />
              {t('operations.housekeeping.distribute')}
            </Button>
          )}
        </div>
      )}

      {totals.total === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <ClipboardCheck className="h-10 w-10 text-muted-foreground" />
            <p className="max-w-md text-sm text-muted-foreground">
              {canPlan ? t('operations.housekeeping.emptyPlanner') : t('operations.housekeeping.empty')}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            <StatCard label={t('operations.housekeeping.status.Pending')} value={totals.pending} icon={Brush} tone="danger"
              active={statusFilter === 'Pending'} onClick={() => toggle('Pending')} />
            <StatCard label={t('operations.housekeeping.status.InProgress')} value={totals.inProgress} icon={Sparkles} tone="warning"
              active={statusFilter === 'InProgress'} onClick={() => toggle('InProgress')} />
            <StatCard label={t('operations.housekeeping.status.Cleaned')} value={totals.cleaned} icon={CheckCircle2} tone="success"
              active={statusFilter === 'Cleaned'} onClick={() => toggle('Cleaned')} />
            <StatCard label={t('operations.housekeeping.status.Inspected')} value={totals.inspected} icon={ShieldCheck} tone="info"
              active={statusFilter === 'Inspected'} onClick={() => toggle('Inspected')} />
            <StatCard label={t('operations.housekeeping.status.Skipped')} value={totals.skipped} icon={SkipForward} tone="muted"
              active={statusFilter === 'Skipped'} onClick={() => toggle('Skipped')} />
            <StatCard label={t('operations.housekeeping.unassigned')} value={totals.unassigned} icon={UserX}
              tone={totals.unassigned > 0 ? 'danger' : 'muted'} active={statusFilter === 'unassigned'} onClick={() => toggle('unassigned')} />
            <div className="rounded-lg border bg-card p-3">
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {t('operations.housekeeping.remaining')}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{formatMinutes(totals.remainingMinutes)}</p>
              <p className="text-xs text-muted-foreground">{t('operations.housekeeping.ofTotal', { total: formatMinutes(totals.totalMinutes) })}</p>
            </div>
          </div>

          {board.attendants.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {board.attendants.map((a) => (
                <Card key={a.userId} className="border-slate-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="truncate text-sm">{a.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{t('operations.housekeeping.roomsDone', { done: a.done, total: a.tasks })}</span>
                      <span>{formatMinutes(a.minutes)}</span>
                    </div>
                    <Progress value={a.tasks === 0 ? 0 : (a.done / a.tasks) * 100} />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Card className="border-slate-200">
            <CardContent className="overflow-x-auto p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('operations.housekeeping.columns.room')}</TableHead>
                    <TableHead>{t('operations.housekeeping.columns.type')}</TableHead>
                    <TableHead>{t('operations.housekeeping.columns.status')}</TableHead>
                    <TableHead className="text-right">{t('operations.housekeeping.columns.minutes')}</TableHead>
                    <TableHead className="min-w-[200px]">{t('operations.housekeeping.columns.attendant')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((task) => (
                    <PlanRow key={task.id} propertyId={property.id} task={task} canAssign={canPlan && isToday} />
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {canPlan && (
        <AutoAssignDialog
          propertyId={property.id}
          open={assignOpen}
          preselected={board.attendants.map((a) => a.userId)}
          onClose={() => setAssignOpen(false)}
        />
      )}
    </>
  );
}

function PlanRow({ propertyId, task, canAssign }: { propertyId: string; task: HousekeepingTaskDto; canAssign: boolean }) {
  const { t } = useTranslation();
  const attendants = useHousekeepingAttendants(propertyId, canAssign);
  const assign = useAssignHousekeepingTask(propertyId);
  const open = task.status === 'Pending' || task.status === 'InProgress';

  const options = useMemo(() => {
    const list = attendants.data ?? [];
    // The current assignee may not be in the housekeeping department: keep them selectable.
    if (task.assignedToUserId && !list.some((a) => a.userId === task.assignedToUserId)) {
      return [{ userId: task.assignedToUserId, name: task.assignedToName ?? '' }, ...list];
    }
    return list;
  }, [attendants.data, task.assignedToUserId, task.assignedToName]);

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-2">
          <span className="font-semibold tabular-nums">{task.roomNumber}</span>
          {task.isPriority && <Star className="h-3 w-3 fill-orange-400 text-orange-400" />}
        </div>
        <p className="text-xs text-muted-foreground">{task.roomTypeName}</p>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className={CLEANING_TYPE_STYLES[task.cleaningType]}>
          {t(`operations.housekeeping.type.${task.cleaningType}`)}
        </Badge>
      </TableCell>
      <TableCell>
        <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', HK_TASK_STATUS_STYLES[task.status])}>
          {t(`operations.housekeeping.status.${task.status}`)}
        </span>
        {task.reworkCount > 0 && (
          <span className="ml-2 text-xs text-orange-700">{t('operations.housekeeping.reworkCount', { count: task.reworkCount })}</span>
        )}
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatMinutes(task.estimatedMinutes)}</TableCell>
      <TableCell>
        {canAssign && open ? (
          <Select
            value={task.assignedToUserId ?? NONE}
            onValueChange={(value) => assign.mutate({ taskId: task.id, userId: fromSelect(value) })}
            disabled={assign.isPending}
          >
            <SelectTrigger className="h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{t('operations.housekeeping.unassigned')}</SelectItem>
              {options.map((a) => (
                <SelectItem key={a.userId} value={a.userId}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-sm">
            {task.assignedToName ?? <span className="text-muted-foreground">{t('operations.housekeeping.unassigned')}</span>}
            {task.sequence > 0 && open && <span className="ml-1 text-xs text-muted-foreground">#{task.sequence}</span>}
          </span>
        )}
      </TableCell>
    </TableRow>
  );
}

// ------------------------------------------------------------------ my route

function MyRouteTab({ propertyId, canInspect, linkedTaskId }: { propertyId: string; canInspect: boolean; linkedTaskId: string | null }) {
  const { t } = useTranslation();
  const query = useMyHousekeepingTasks(propertyId);
  const tasks = query.data ?? [];

  const todo = tasks.filter((x) => x.status === 'Pending' || x.status === 'InProgress');
  const done = tasks.filter((x) => !(x.status === 'Pending' || x.status === 'InProgress'));
  const remaining = todo.reduce((sum, x) => sum + x.estimatedMinutes, 0);

  if (query.isLoading) {
    return (
      <div className="flex h-40 items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        {t('common.loading')}
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">{t('operations.housekeeping.mineEmpty')}</CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between rounded-lg border bg-card p-3">
        <span className="text-sm">{t('operations.housekeeping.roomsDone', { done: done.length, total: tasks.length })}</span>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          {formatMinutes(remaining)}
        </span>
      </div>
      <Progress value={(done.length / tasks.length) * 100} />

      <div className="space-y-3">
        {todo.map((task) => (
          <HousekeepingTaskCard key={task.id} propertyId={propertyId} task={task} highlighted={task.id === linkedTaskId} canClean canInspect={canInspect} />
        ))}
      </div>

      {done.length > 0 && (
        <div className="space-y-3">
          <h3 className="pt-2 text-sm font-medium text-muted-foreground">{t('operations.housekeeping.finished')}</h3>
          {done.map((task) => (
            <HousekeepingTaskCard key={task.id} propertyId={propertyId} task={task} highlighted={task.id === linkedTaskId} canClean canInspect={false} />
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ inspection

function InspectionTab({ propertyId, tasks, canClean, linkedTaskId }: { propertyId: string; tasks: HousekeepingTaskDto[]; canClean: boolean; linkedTaskId: string | null }) {
  const { t } = useTranslation();
  const cleaned = tasks.filter((x) => x.status === 'Cleaned');

  if (cleaned.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">{t('operations.housekeeping.inspectionEmpty')}</CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cleaned.map((task) => (
        <HousekeepingTaskCard key={task.id} propertyId={propertyId} task={task} highlighted={task.id === linkedTaskId} canClean={canClean} canInspect showAssignee />
      ))}
    </div>
  );
}
