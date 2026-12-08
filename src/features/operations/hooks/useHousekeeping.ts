import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { housekeepingApi } from '../api/operations.api';
import type { HousekeepingAction } from '../api/types';
import { useOpsMutation } from './useOperationsQueries';

// Attendants and supervisors work the same rooms from different devices: keep it fresh.
const HK_REFRESH_MS = 20 * 1000;

function useKey() {
  const tenantId = useAuthStore((state) => state.user?.tenantId ?? 'none');
  return (...parts: unknown[]) => ['ops', tenantId, ...parts];
}

export function useHousekeepingBoard(propertyId: string | null, enabled = true) {
  const key = useKey();
  return useQuery({
    queryKey: key(propertyId, 'housekeeping', 'board'),
    queryFn: () => housekeepingApi.board(propertyId!),
    enabled: !!propertyId && enabled,
    placeholderData: keepPreviousData,
    refetchInterval: HK_REFRESH_MS,
  });
}

export function useMyHousekeepingTasks(propertyId: string | null, enabled = true) {
  const key = useKey();
  return useQuery({
    queryKey: key(propertyId, 'housekeeping', 'mine'),
    queryFn: () => housekeepingApi.myTasks(propertyId!),
    enabled: !!propertyId && enabled,
    placeholderData: keepPreviousData,
    refetchInterval: HK_REFRESH_MS,
  });
}

export function useHousekeepingAttendants(propertyId: string | null, enabled: boolean) {
  const key = useKey();
  return useQuery({
    queryKey: key(propertyId, 'housekeeping', 'attendants'),
    queryFn: () => housekeepingApi.attendants(propertyId!),
    enabled: !!propertyId && enabled,
    staleTime: 5 * 60 * 1000,
  });
}

// Housekeeping changes room status too, so mutations refresh the whole property scope.

export function useGeneratePlan(propertyId: string, successMessage: (created: number, updated: number) => string) {
  return useOpsMutation({
    mutationFn: () => housekeepingApi.generate(propertyId),
    invalidate: [[propertyId]],
    successMessage: (result) => successMessage(result.created, result.updated),
  });
}

export function useAutoAssign(propertyId: string, successMessage: (assigned: number) => string) {
  return useOpsMutation({
    mutationFn: (vars: { attendantUserIds: string[]; rebalanceAll: boolean }) =>
      housekeepingApi.autoAssign(propertyId, vars.attendantUserIds, vars.rebalanceAll),
    invalidate: [[propertyId]],
    successMessage: (result) => successMessage(result.assigned),
  });
}

export function useAssignHousekeepingTask(propertyId: string) {
  return useOpsMutation({
    mutationFn: (vars: { taskId: string; userId: string | null }) =>
      housekeepingApi.assign(propertyId, vars.taskId, vars.userId),
    invalidate: [[propertyId]],
  });
}

export function useHousekeepingAction(propertyId: string) {
  return useOpsMutation({
    mutationFn: (vars: { taskId: string; action: HousekeepingAction }) =>
      housekeepingApi.act(propertyId, vars.taskId, vars.action),
    invalidate: [[propertyId]],
  });
}

export function useSkipHousekeepingTask(propertyId: string) {
  return useOpsMutation({
    mutationFn: (vars: { taskId: string; reason: string }) => housekeepingApi.skip(propertyId, vars.taskId, vars.reason),
    invalidate: [[propertyId]],
  });
}

export function useInspectHousekeepingTask(propertyId: string) {
  return useOpsMutation({
    mutationFn: (vars: { taskId: string; passed: boolean; note?: string | null }) =>
      housekeepingApi.inspect(propertyId, vars.taskId, vars.passed, vars.note),
    invalidate: [[propertyId]],
  });
}
