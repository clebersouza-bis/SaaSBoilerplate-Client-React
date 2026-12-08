import api from '@/lib/api/client';
import type {
  AssignTicketRequest,
  AutoAssignResultDto,
  GeneratePlanResultDto,
  HousekeepingAction,
  HousekeepingAttendantDto,
  HousekeepingBoardDto,
  HousekeepingTaskDto,
  CreateTicketRequest,
  DepartmentDto,
  DepartmentMemberDto,
  ListRoomsParams,
  ListTicketsParams,
  LocationDto,
  Paged,
  PropertyDto,
  RoomDto,
  RoomHousekeepingStatus,
  RoomOccupancyStatus,
  RoomStatusSummaryDto,
  RoomTypeDto,
  ServiceItemDto,
  TicketActivityDto,
  TicketDto,
  TicketListItemDto,
  TicketSummaryDto,
  TicketTransition,
  UpdateTicketRequest,
  UpsertDepartmentRequest,
  UpsertLocationRequest,
  UpsertPropertyRequest,
  UpsertRoomRequest,
  UpsertRoomTypeRequest,
  UpsertServiceItemRequest,
} from './types';

// Backend envelope: ApiResponse<T> { success, data, page?, pageSize?, total? }.
interface Envelope<T> {
  success: boolean;
  data: T;
  page?: number | null;
  pageSize?: number | null;
  total?: number | null;
}

async function get<T>(url: string, params?: object): Promise<T> {
  const { data } = await api.get<Envelope<T>>(url, { params });
  return data.data;
}

async function getPaged<T>(url: string, params?: object): Promise<Paged<T>> {
  const { data } = await api.get<Envelope<T[]>>(url, { params });
  const items = Array.isArray(data.data) ? data.data : [];
  return {
    items,
    total: data.total ?? items.length,
    page: data.page ?? 1,
    pageSize: data.pageSize ?? items.length,
  };
}

async function post<T = unknown>(url: string, body?: unknown): Promise<T> {
  const { data } = await api.post<Envelope<T>>(url, body ?? {});
  return data.data;
}

async function put(url: string, body: unknown): Promise<void> {
  await api.put(url, body);
}

async function patch(url: string, body: unknown): Promise<void> {
  await api.patch(url, body);
}

async function del(url: string): Promise<void> {
  await api.delete(url);
}

/** Drops empty values so optional filters are not sent as "" or null. */
function clean<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ) as Partial<T>;
}

const p = (propertyId: string) => `/properties/${propertyId}`;

export const propertiesApi = {
  list: (params: { page?: number; pageSize?: number; search?: string; isActive?: boolean } = {}) =>
    getPaged<PropertyDto>('/properties', clean({ page: 1, pageSize: 100, ...params })),
  get: (id: string) => get<PropertyDto>(`/properties/${id}`),
  create: (body: UpsertPropertyRequest) => post<{ id: string }>('/properties', body),
  update: (id: string, body: UpsertPropertyRequest) => put(`/properties/${id}`, body),
  remove: (id: string) => del(`/properties/${id}`),
};

export const setupApi = {
  roomTypes: {
    list: (propertyId: string) => get<RoomTypeDto[]>(`${p(propertyId)}/room-types`),
    create: (propertyId: string, body: UpsertRoomTypeRequest) =>
      post<{ id: string }>(`${p(propertyId)}/room-types`, body),
    update: (propertyId: string, id: string, body: UpsertRoomTypeRequest) =>
      put(`${p(propertyId)}/room-types/${id}`, body),
    remove: (propertyId: string, id: string) => del(`${p(propertyId)}/room-types/${id}`),
  },
  locations: {
    list: (propertyId: string) => get<LocationDto[]>(`${p(propertyId)}/locations`),
    create: (propertyId: string, body: UpsertLocationRequest) =>
      post<{ id: string }>(`${p(propertyId)}/locations`, body),
    update: (propertyId: string, id: string, body: UpsertLocationRequest) =>
      put(`${p(propertyId)}/locations/${id}`, body),
    remove: (propertyId: string, id: string) => del(`${p(propertyId)}/locations/${id}`),
  },
  serviceItems: {
    list: (propertyId: string) => get<ServiceItemDto[]>(`${p(propertyId)}/service-items`),
    create: (propertyId: string, body: UpsertServiceItemRequest) =>
      post<{ id: string }>(`${p(propertyId)}/service-items`, body),
    update: (propertyId: string, id: string, body: UpsertServiceItemRequest) =>
      put(`${p(propertyId)}/service-items/${id}`, body),
    remove: (propertyId: string, id: string) => del(`${p(propertyId)}/service-items/${id}`),
  },
  departments: {
    list: (propertyId: string) => get<DepartmentDto[]>(`${p(propertyId)}/departments`),
    create: (propertyId: string, body: UpsertDepartmentRequest) =>
      post<{ id: string }>(`${p(propertyId)}/departments`, body),
    update: (propertyId: string, id: string, body: UpsertDepartmentRequest) =>
      put(`${p(propertyId)}/departments/${id}`, body),
    remove: (propertyId: string, id: string) => del(`${p(propertyId)}/departments/${id}`),
    seedDefaults: (propertyId: string) => post(`${p(propertyId)}/departments/seed-defaults`),
    members: (propertyId: string, id: string) =>
      get<DepartmentMemberDto[]>(`${p(propertyId)}/departments/${id}/members`),
    addMember: (propertyId: string, id: string, userId: string, isSupervisor: boolean) =>
      post(`${p(propertyId)}/departments/${id}/members`, { userId, isSupervisor }),
    removeMember: (propertyId: string, id: string, userId: string) =>
      del(`${p(propertyId)}/departments/${id}/members/${userId}`),
  },
};

export const roomsApi = {
  list: (propertyId: string, params: ListRoomsParams = {}) =>
    getPaged<RoomDto>(`${p(propertyId)}/rooms`, clean({ page: 1, pageSize: 100, ...params })),
  summary: (propertyId: string) => get<RoomStatusSummaryDto>(`${p(propertyId)}/rooms/summary`),
  create: (propertyId: string, body: UpsertRoomRequest) => post<{ id: string }>(`${p(propertyId)}/rooms`, body),
  bulkCreate: (propertyId: string, rooms: UpsertRoomRequest[]) => post(`${p(propertyId)}/rooms/bulk`, { rooms }),
  update: (propertyId: string, id: string, body: UpsertRoomRequest) => put(`${p(propertyId)}/rooms/${id}`, body),
  remove: (propertyId: string, id: string) => del(`${p(propertyId)}/rooms/${id}`),
  setHousekeeping: (propertyId: string, id: string, status: RoomHousekeepingStatus) =>
    patch(`${p(propertyId)}/rooms/${id}/housekeeping-status`, { status }),
  setOccupancy: (propertyId: string, id: string, status: RoomOccupancyStatus) =>
    patch(`${p(propertyId)}/rooms/${id}/occupancy-status`, { status }),
  setAvailability: (
    propertyId: string,
    id: string,
    body: { isOutOfOrder: boolean; isOutOfService: boolean; reason?: string | null }
  ) => patch(`${p(propertyId)}/rooms/${id}/availability`, body),
  setDoNotDisturb: (propertyId: string, id: string, doNotDisturb: boolean) =>
    patch(`${p(propertyId)}/rooms/${id}/do-not-disturb`, { doNotDisturb }),
};

export const ticketsApi = {
  list: (propertyId: string, params: ListTicketsParams = {}) =>
    getPaged<TicketListItemDto>(`${p(propertyId)}/tickets`, clean({ page: 1, pageSize: 25, ...params })),
  summary: (propertyId: string) => get<TicketSummaryDto>(`${p(propertyId)}/tickets/summary`),
  get: (propertyId: string, id: string) => get<TicketDto>(`${p(propertyId)}/tickets/${id}`),
  activities: (propertyId: string, id: string) =>
    get<TicketActivityDto[]>(`${p(propertyId)}/tickets/${id}/activities`),
  create: (propertyId: string, body: CreateTicketRequest) =>
    post<{ id: string; number: number }>(`${p(propertyId)}/tickets`, body),
  update: (propertyId: string, id: string, body: UpdateTicketRequest) =>
    put(`${p(propertyId)}/tickets/${id}`, body),
  assign: (propertyId: string, id: string, body: AssignTicketRequest) =>
    post(`${p(propertyId)}/tickets/${id}/assign`, body),
  transition: (propertyId: string, id: string, action: TicketTransition, note?: string | null) =>
    post(`${p(propertyId)}/tickets/${id}/${action}`, action === 'start' ? undefined : { note: note || null }),
  comment: (propertyId: string, id: string, message: string, isInternal: boolean) =>
    post(`${p(propertyId)}/tickets/${id}/comments`, { message, isInternal }),
  remove: (propertyId: string, id: string) => del(`${p(propertyId)}/tickets/${id}`),
};

export const housekeepingApi = {
  board: (propertyId: string, date?: string) =>
    get<HousekeepingBoardDto>(`${p(propertyId)}/housekeeping/board`, clean({ date })),
  myTasks: (propertyId: string) => get<HousekeepingTaskDto[]>(`${p(propertyId)}/housekeeping/my-tasks`),
  attendants: (propertyId: string) => get<HousekeepingAttendantDto[]>(`${p(propertyId)}/housekeeping/attendants`),
  generate: (propertyId: string) => post<GeneratePlanResultDto>(`${p(propertyId)}/housekeeping/plan`, {}),
  autoAssign: (propertyId: string, attendantUserIds: string[], rebalanceAll: boolean) =>
    post<AutoAssignResultDto>(`${p(propertyId)}/housekeeping/plan/auto-assign`, { attendantUserIds, rebalanceAll }),
  assign: (propertyId: string, taskId: string, userId: string | null) =>
    post(`${p(propertyId)}/housekeeping/tasks/${taskId}/assign`, { userId }),
  act: (propertyId: string, taskId: string, action: HousekeepingAction) =>
    post(`${p(propertyId)}/housekeeping/tasks/${taskId}/${action}`),
  skip: (propertyId: string, taskId: string, reason: string) =>
    post(`${p(propertyId)}/housekeeping/tasks/${taskId}/skip`, { reason }),
  inspect: (propertyId: string, taskId: string, passed: boolean, note?: string | null) =>
    post(`${p(propertyId)}/housekeeping/tasks/${taskId}/inspect`, { passed, note: note || null }),
};

export interface TenantUserOption {
  id: string;
  name: string;
  email: string;
}

/** Tenant users, used to add department members. Requires users.read. */
export async function listTenantUsers(): Promise<TenantUserOption[]> {
  const { data } = await api.get('/users');
  const raw: unknown = Array.isArray(data) ? data : data?.data;
  if (!Array.isArray(raw)) return [];
  return raw.map((u: { id: string; email: string; firstName?: string; lastName?: string; name?: string }) => ({
    id: u.id,
    email: u.email,
    name: u.name || [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email,
  }));
}
