import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlarmClock,
  Bell,
  CheckCheck,
  ClipboardCheck,
  Gem,
  Info,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { notificationsApi } from '@/features/operations/api/extras.api';
import type { NotificationDto, NotificationType } from '@/features/operations/api/extras.types';
import { useNotificationFeed, useUnreadNotifications } from '@/features/operations/hooks/useExtrasQueries';
import { formatRelative } from '@/features/operations/utils/format';

const ICONS: Record<NotificationType, { icon: React.ComponentType<{ className?: string }>; tone: string }> = {
  TicketAssigned: { icon: UserCheck, tone: 'text-sky-600' },
  TicketOverdue: { icon: AlarmClock, tone: 'text-amber-600' },
  TicketEscalated: { icon: ShieldAlert, tone: 'text-red-600' },
  RoomReadyForInspection: { icon: ClipboardCheck, tone: 'text-emerald-600' },
  InspectionFailed: { icon: XCircle, tone: 'text-red-600' },
  LostItemLogged: { icon: Gem, tone: 'text-purple-600' },
  General: { icon: Info, tone: 'text-muted-foreground' },
};

/** The bell: unread count polled every 30 s, the latest 30 on open, click to go there. */
export function NotificationBell() {
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const tenantId = useAuthStore((s) => s.user?.tenantId ?? 'none');
  const [open, setOpen] = useState(false);

  const unread = useUnreadNotifications();
  const feed = useNotificationFeed(open);
  const count = unread.data ?? 0;
  const items = feed.data?.items ?? [];

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['ops', tenantId, 'notifications'] });

  const openItem = async (n: NotificationDto) => {
    setOpen(false);
    if (!n.readAt) {
      await notificationsApi.markRead(n.id);
      void refresh();
    }
    if (n.link) {
      const [path, query] = n.link.split('?');
      await navigate({ to: path, search: Object.fromEntries(new URLSearchParams(query ?? '')) as never });
    }
  };

  const markAll = async () => {
    await notificationsApi.markAllRead();
    void refresh();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative" aria-label={t('common.notifications')}>
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="font-semibold">{t('notifications.title')}</span>
          {count > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => void markAll()}>
              <CheckCheck className="mr-1 h-3.5 w-3.5" />
              {t('notifications.markAll')}
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-[420px]">
          {items.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              {feed.isLoading ? t('common.loading') : t('notifications.empty')}
            </p>
          ) : (
            <ul className="divide-y">
              {items.map((n) => {
                const { icon: Icon, tone } = ICONS[n.type] ?? ICONS.General;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => void openItem(n)}
                      className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-accent/50', !n.readAt && 'bg-primary/5')}
                    >
                      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tone)} />
                      <div className="min-w-0 flex-1">
                        <div className={cn('text-sm', !n.readAt && 'font-semibold')}>{n.title}</div>
                        {n.body && <div className="line-clamp-2 text-xs text-muted-foreground">{n.body}</div>}
                        <div className="mt-0.5 text-[11px] text-muted-foreground">{formatRelative(n.createdAt, currentLanguage)}</div>
                      </div>
                      {!n.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
