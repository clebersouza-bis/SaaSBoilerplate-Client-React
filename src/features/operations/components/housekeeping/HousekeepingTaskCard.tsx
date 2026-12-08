import { useState } from 'react';
import { AlertTriangle, BellOff, Camera, CheckCircle2, Clock, Loader2, Play, RotateCcw, ShieldCheck, SkipForward, Star, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import type { HousekeepingTaskDto } from '../../api/types';
import {
  useHousekeepingAction,
  useInspectHousekeepingTask,
  useSkipHousekeepingTask,
} from '../../hooks/useHousekeeping';
import { ReasonDialog } from './ReasonDialog';
import { PhotoStrip } from '../photos/PhotoStrip';
import { CLEANING_TYPE_STYLES, HK_TASK_STATUS_STYLES, formatMinutes } from './housekeeping-styles';

interface Props {
  propertyId: string;
  task: HousekeepingTaskDto;
  /** Attendant actions: start, done, skip, resume. */
  canClean: boolean;
  /** Pass / fail on cleaned rooms. */
  canInspect: boolean;
  showAssignee?: boolean;
  /** Opened from a notification: scroll into view and show the photos. */
  highlighted?: boolean;
}

/**
 * One room of the day, sized for a phone: big room number, what kind of clean, and the one
 * or two buttons that make sense for its current state.
 */
export function HousekeepingTaskCard({ propertyId, task, canClean, canInspect, showAssignee, highlighted }: Props) {
  const { t } = useTranslation();
  const act = useHousekeepingAction(propertyId);
  const skip = useSkipHousekeepingTask(propertyId);
  const inspect = useInspectHousekeepingTask(propertyId);
  const [dialog, setDialog] = useState<'skip' | 'fail' | null>(null);
  // Photos load on demand: a board of 100 rooms must not fire 100 requests.
  const [showPhotos, setShowPhotos] = useState(!!highlighted);

  const busy = act.isPending || skip.isPending || inspect.isPending;
  const run = (action: 'start' | 'complete' | 'resume') => act.mutate({ taskId: task.id, action });

  return (
    <Card
      ref={(el) => {
        if (el && highlighted) el.scrollIntoView({ block: 'center' });
      }}
      className={cn(
        'border-slate-200',
        task.isPriority && task.status === 'Pending' && 'border-l-4 border-l-orange-400',
        highlighted && 'ring-2 ring-primary'
      )}
    >
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold tabular-nums">{task.roomNumber}</span>
              {task.isPriority && <Star className="h-4 w-4 fill-orange-400 text-orange-400" aria-label={t('operations.housekeeping.priority')} />}
              {task.doNotDisturb && <BellOff className="h-4 w-4 text-purple-600" aria-label={t('operations.rooms.summary.doNotDisturb')} />}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {[task.floor && t('operations.rooms.floorLabel', { floor: task.floor }), task.roomTypeName].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', HK_TASK_STATUS_STYLES[task.status])}>
              {t(`operations.housekeeping.status.${task.status}`)}
            </span>
            <Badge variant="outline" className={CLEANING_TYPE_STYLES[task.cleaningType]}>
              {t(`operations.housekeeping.type.${task.cleaningType}`)}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatMinutes(task.estimatedMinutes)}
          </span>
          {showAssignee && (
            <span>{task.assignedToName ?? t('operations.housekeeping.unassigned')}</span>
          )}
          <button
            type="button"
            className="ml-auto flex items-center gap-1 hover:text-primary"
            onClick={() => setShowPhotos((v) => !v)}
          >
            <Camera className="h-3 w-3" />
            {t('operations.photos.title')}
          </button>
        </div>

        {showPhotos && (
          <PhotoStrip
            propertyId={propertyId}
            ownerType="HousekeepingTask"
            ownerId={task.id}
            canAdd={canClean || canInspect}
            compact
          />
        )}

        {task.reworkCount > 0 && task.inspectionNote && task.status !== 'Inspected' && (
          <p className="flex items-start gap-1 rounded-md bg-orange-50 p-2 text-xs text-orange-800 dark:bg-orange-950/40 dark:text-orange-200">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
            {t('operations.housekeeping.rework', { note: task.inspectionNote })}
          </p>
        )}
        {task.status === 'Skipped' && task.skipReason && (
          <p className="text-xs text-muted-foreground">{t('operations.housekeeping.skippedBecause', { reason: task.skipReason })}</p>
        )}

        <div className="flex flex-wrap gap-2">
          {canClean && task.status === 'Pending' && (
            <>
              <Button className="flex-1" onClick={() => run('start')} disabled={busy}>
                {act.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
                {t('operations.housekeeping.actions.start')}
              </Button>
              <Button variant="outline" onClick={() => run('complete')} disabled={busy}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {t('operations.housekeeping.actions.complete')}
              </Button>
            </>
          )}
          {canClean && task.status === 'InProgress' && (
            <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={() => run('complete')} disabled={busy}>
              {act.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
              {t('operations.housekeeping.actions.complete')}
            </Button>
          )}
          {canClean && (task.status === 'Pending' || task.status === 'InProgress') && (
            <Button variant="ghost" size="icon" onClick={() => setDialog('skip')} disabled={busy} title={t('operations.housekeeping.actions.skip')}>
              <SkipForward className="h-4 w-4" />
              <span className="sr-only">{t('operations.housekeeping.actions.skip')}</span>
            </Button>
          )}
          {canClean && task.status === 'Skipped' && (
            <Button variant="outline" onClick={() => run('resume')} disabled={busy}>
              <RotateCcw className="mr-2 h-4 w-4" />
              {t('operations.housekeeping.actions.resume')}
            </Button>
          )}
          {canInspect && task.status === 'Cleaned' && (
            <>
              <Button
                className="flex-1 bg-sky-600 hover:bg-sky-700"
                onClick={() => inspect.mutate({ taskId: task.id, passed: true })}
                disabled={busy}
              >
                {inspect.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                {t('operations.housekeeping.actions.pass')}
              </Button>
              <Button variant="outline" className="text-red-700" onClick={() => setDialog('fail')} disabled={busy}>
                <XCircle className="mr-2 h-4 w-4" />
                {t('operations.housekeeping.actions.fail')}
              </Button>
            </>
          )}
        </div>
      </CardContent>

      <ReasonDialog
        open={dialog === 'skip'}
        title={t('operations.housekeeping.skipDialog.title', { room: task.roomNumber })}
        placeholder={t('operations.housekeeping.skipDialog.placeholder')}
        suggestions={[
          t('operations.housekeeping.skipDialog.dnd'),
          t('operations.housekeeping.skipDialog.refused'),
          t('operations.housekeeping.skipDialog.guestInside'),
        ]}
        confirmLabel={t('operations.housekeeping.actions.skip')}
        pending={skip.isPending}
        onClose={() => setDialog(null)}
        onConfirm={(reason) => skip.mutate({ taskId: task.id, reason }, { onSuccess: () => setDialog(null) })}
      />
      <ReasonDialog
        open={dialog === 'fail'}
        title={t('operations.housekeeping.failDialog.title', { room: task.roomNumber })}
        description={t('operations.housekeeping.failDialog.description')}
        placeholder={t('operations.housekeeping.failDialog.placeholder')}
        confirmLabel={t('operations.housekeeping.actions.fail')}
        pending={inspect.isPending}
        onClose={() => setDialog(null)}
        onConfirm={(note) => inspect.mutate({ taskId: task.id, passed: false, note }, { onSuccess: () => setDialog(null) })}
      />
    </Card>
  );
}
