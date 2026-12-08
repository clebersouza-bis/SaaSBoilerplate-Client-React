import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { attachmentsApi, lostFoundApi, notificationsApi, staysApi } from '../api/extras.api';
import type { AttachmentOwnerType, ListLostItemsParams, ListStaysParams } from '../api/extras.types';

// Same key layout as useOperationsQueries: ['ops', tenantId, propertyId, ...].
function useOpsKey() {
  const tenantId = useAuthStore((state) => state.user?.tenantId ?? 'none');
  return (...parts: unknown[]) => ['ops', tenantId, ...parts];
}

export function useNotificationFeed(open: boolean) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key('notifications', 'feed'),
    queryFn: () => notificationsApi.feed(false, 30),
    enabled: open,
    staleTime: 10 * 1000,
  });
}

/** Unread badge: polled every 30 s while the tab is visible. */
export function useUnreadNotifications() {
  const key = useOpsKey();
  return useQuery({
    queryKey: key('notifications', 'unread'),
    queryFn: notificationsApi.unreadCount,
    refetchInterval: 30 * 1000,
    refetchIntervalInBackground: false,
    staleTime: 15 * 1000,
  });
}

export function useAttachments(propertyId: string | null, ownerType: AttachmentOwnerType, ownerId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'attachments', ownerType, ownerId),
    queryFn: () => attachmentsApi.list(propertyId!, ownerType, ownerId!),
    enabled: !!propertyId && !!ownerId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLostItems(propertyId: string | null, params: ListLostItemsParams) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'lost-found', 'list', params),
    queryFn: () => lostFoundApi.list(propertyId!, params),
    enabled: !!propertyId,
    placeholderData: keepPreviousData,
  });
}

export function useLostFoundSummary(propertyId: string | null, enabled = true) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'lost-found', 'summary'),
    queryFn: () => lostFoundApi.summary(propertyId!),
    enabled: !!propertyId && enabled,
  });
}

export function useLostItem(propertyId: string | null, id: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'lost-found', 'item', id),
    queryFn: () => lostFoundApi.get(propertyId!, id!),
    enabled: !!propertyId && !!id,
  });
}

export function useStays(propertyId: string | null, params: ListStaysParams, enabled = true) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'stays', params),
    queryFn: () => staysApi.list(propertyId!, params),
    enabled: !!propertyId && enabled,
    refetchInterval: 60 * 1000,
  });
}
