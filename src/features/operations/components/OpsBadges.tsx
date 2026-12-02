import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import type { RoomHousekeepingStatus, TicketPriority, TicketStatus } from '../api/types';
import { HOUSEKEEPING_STYLES, TICKET_PRIORITY_STYLES, TICKET_STATUS_STYLES } from '../utils/format';

const base = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap';

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const { t } = useTranslation();
  return <span className={cn(base, TICKET_STATUS_STYLES[status])}>{t(`operations.enums.ticketStatus.${status}`)}</span>;
}

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  const { t } = useTranslation();
  return (
    <span className={cn(base, TICKET_PRIORITY_STYLES[priority])}>
      {priority === 'Urgent' && <AlertTriangle className="h-3 w-3" />}
      {t(`operations.enums.ticketPriority.${priority}`)}
    </span>
  );
}

export function HousekeepingBadge({ status }: { status: RoomHousekeepingStatus }) {
  const { t } = useTranslation();
  return (
    <span className={cn(base, HOUSEKEEPING_STYLES[status].badge)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', HOUSEKEEPING_STYLES[status].dot)} />
      {t(`operations.enums.housekeeping.${status}`)}
    </span>
  );
}
