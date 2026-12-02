import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { toast } from '@/hooks/use-toast';
import { listTenantUsers, propertiesApi, roomsApi, setupApi, ticketsApi } from '../api/operations.api';
import type { ListRoomsParams, ListTicketsParams } from '../api/types';

// Every key starts with ['ops', tenantId] so switching tenants never shows stale data,
// and invalidating ['ops', tenantId, propertyId] refreshes everything of one property.
function useOpsKey() {
  const tenantId = useAuthStore((state) => state.user?.tenantId ?? 'none');
  return (...parts: unknown[]) => ['ops', tenantId, ...parts];
}

export function useProperties() {
  const key = useOpsKey();
  return useQuery({
    queryKey: key('properties'),
    queryFn: () => propertiesApi.list(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useRoomTypes(propertyId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'room-types'),
    queryFn: () => setupApi.roomTypes.list(propertyId!),
    enabled: !!propertyId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLocations(propertyId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'locations'),
    queryFn: () => setupApi.locations.list(propertyId!),
    enabled: !!propertyId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useDepartments(propertyId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'departments'),
    queryFn: () => setupApi.departments.list(propertyId!),
    enabled: !!propertyId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useDepartmentMembers(propertyId: string | null, departmentId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'departments', departmentId, 'members'),
    queryFn: () => setupApi.departments.members(propertyId!, departmentId!),
    enabled: !!propertyId && !!departmentId,
    staleTime: 60 * 1000,
  });
}

export function useServiceItems(propertyId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'service-items'),
    queryFn: () => setupApi.serviceItems.list(propertyId!),
    enabled: !!propertyId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useTenantUsers(enabled: boolean) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key('tenant-users'),
    queryFn: listTenantUsers,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

// Operational boards refresh on their own so several staff see each other's changes.
const LIVE_REFRESH_MS = 30 * 1000;

export function useRooms(propertyId: string | null, params: ListRoomsParams = {}) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'rooms', params),
    queryFn: () => roomsApi.list(propertyId!, { pageSize: 100, ...params }),
    enabled: !!propertyId,
    placeholderData: keepPreviousData,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

/** Every room of the property (all pages), for the room board. Filtering happens on the client. */
export function useRoomBoard(propertyId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'rooms', 'board'),
    queryFn: async () => {
      const pageSize = 100;
      const first = await roomsApi.list(propertyId!, { page: 1, pageSize });
      const pages = Math.min(Math.ceil(first.total / pageSize), 30);
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, pages - 1) }, (_, i) => roomsApi.list(propertyId!, { page: i + 2, pageSize }))
      );
      return [first, ...rest].flatMap((page) => page.items);
    },
    enabled: !!propertyId,
    placeholderData: keepPreviousData,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useRoomSummary(propertyId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'rooms-summary'),
    queryFn: () => roomsApi.summary(propertyId!),
    enabled: !!propertyId,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useTickets(propertyId: string | null, params: ListTicketsParams) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'tickets', params),
    queryFn: () => ticketsApi.list(propertyId!, params),
    enabled: !!propertyId,
    placeholderData: keepPreviousData,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useTicketSummary(propertyId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'tickets-summary'),
    queryFn: () => ticketsApi.summary(propertyId!),
    enabled: !!propertyId,
    refetchInterval: LIVE_REFRESH_MS,
  });
}

export function useTicket(propertyId: string | null, ticketId: string | null) {
  const key = useOpsKey();
  return useQuery({
    queryKey: key(propertyId, 'tickets', 'detail', ticketId),
    queryFn: () => ticketsApi.get(propertyId!, ticketId!),
    enabled: !!propertyId && !!ticketId,
  });
}

/**
 * Mutation that refreshes the given scopes on success and shows an optional success toast.
 * Error toasts are already raised by the axios interceptor (400/404/409/422/5xx) and 403
 * opens the permission modal, so callers do not handle errors themselves.
 */
export function useOpsMutation<TVariables, TResult = unknown>(options: {
  mutationFn: (variables: TVariables) => Promise<TResult>;
  /** Key suffixes under ['ops', tenantId] to invalidate, e.g. [[propertyId]] or [['properties']]. */
  invalidate: unknown[][];
  successMessage?: string | ((result: TResult, variables: TVariables) => string);
  onSuccess?: (result: TResult, variables: TVariables) => void;
}) {
  const queryClient = useQueryClient();
  const key = useOpsKey();

  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: async (result, variables) => {
      await Promise.all(
        options.invalidate.map((suffix) => queryClient.invalidateQueries({ queryKey: key(...suffix) }))
      );
      if (options.successMessage) {
        const description =
          typeof options.successMessage === 'function'
            ? options.successMessage(result, variables)
            : options.successMessage;
        toast({ title: description });
      }
      options.onSuccess?.(result, variables);
    },
  });
}
