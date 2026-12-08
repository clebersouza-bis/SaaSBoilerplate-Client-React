import api from '@/lib/api/client';
import type {
  AttachmentDto,
  AttachmentOwnerType,
  GuestDto,
  ListLostItemsParams,
  ListStaysParams,
  LogLostItemRequest,
  LostFoundSummaryDto,
  LostItemCategory,
  LostItemDto,
  LostItemReturnMethod,
  NotificationFeedDto,
  StayDto,
  UpsertGuestRequest,
  UpsertStayRequest,
  UserPropertyAccessDto,
} from './extras.types';
import type { Paged } from './types';

interface Envelope<T> {
  success: boolean;
  data: T;
  page?: number | null;
  pageSize?: number | null;
  total?: number | null;
}

const get = async <T,>(url: string, params?: object) => (await api.get<Envelope<T>>(url, { params })).data.data;
const post = async <T = unknown,>(url: string, body?: unknown) => (await api.post<Envelope<T>>(url, body ?? {})).data.data;
const put = async (url: string, body: unknown) => {
  await api.put(url, body);
};
const del = async (url: string) => {
  await api.delete(url);
};

async function getPaged<T>(url: string, params?: object): Promise<Paged<T>> {
  const { data } = await api.get<Envelope<T[]>>(url, { params });
  const items = Array.isArray(data.data) ? data.data : [];
  return { items, total: data.total ?? items.length, page: data.page ?? 1, pageSize: data.pageSize ?? items.length };
}

function clean<T extends object>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  ) as Partial<T>;
}

const p = (propertyId: string) => `/properties/${propertyId}`;

/**
 * Signed file URLs come back as "/api/files/...". In development the API runs on another
 * origin than Vite, so resolve them against the API base URL.
 */
export function resolveFileUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  const base = String(api.defaults.baseURL ?? '');
  const origin = base.replace(/\/api\/?$/i, '');
  return origin + url;
}

export const notificationsApi = {
  feed: (unreadOnly = false, take = 30) => get<NotificationFeedDto>('/notifications', { unreadOnly, take }),
  unreadCount: async () => (await get<{ count: number }>('/notifications/unread-count')).count,
  markRead: (id: string) => post(`/notifications/${id}/read`),
  markAllRead: () => post('/notifications/read-all'),
};

const ownerPath: Record<AttachmentOwnerType, string> = {
  Ticket: 'tickets',
  HousekeepingTask: 'housekeeping/tasks',
  LostItem: 'lost-found',
};

export const attachmentsApi = {
  list: (propertyId: string, ownerType: AttachmentOwnerType, ownerId: string) =>
    get<AttachmentDto[]>(`${p(propertyId)}/${ownerPath[ownerType]}/${ownerId}/attachments`),
  upload: async (propertyId: string, ownerType: AttachmentOwnerType, ownerId: string, file: Blob, fileName: string, caption?: string) => {
    const form = new FormData();
    form.append('file', file, fileName);
    if (caption) form.append('caption', caption);
    const { data } = await api.post<Envelope<AttachmentDto>>(
      `${p(propertyId)}/${ownerPath[ownerType]}/${ownerId}/attachments`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data.data;
  },
  remove: (propertyId: string, ownerType: AttachmentOwnerType, ownerId: string, id: string) =>
    del(`${p(propertyId)}/${ownerPath[ownerType]}/${ownerId}/attachments/${id}`),
};

export const lostFoundApi = {
  list: (propertyId: string, params: ListLostItemsParams = {}) =>
    getPaged<LostItemDto>(`${p(propertyId)}/lost-found`, clean({ page: 1, pageSize: 50, ...params })),
  summary: (propertyId: string) => get<LostFoundSummaryDto>(`${p(propertyId)}/lost-found/summary`),
  get: (propertyId: string, id: string) => get<LostItemDto>(`${p(propertyId)}/lost-found/${id}`),
  log: (propertyId: string, body: LogLostItemRequest) => post<LostItemDto>(`${p(propertyId)}/lost-found`, body),
  update: (
    propertyId: string,
    id: string,
    body: { category: LostItemCategory; description: string; isValuable: boolean; foundWhere?: string | null; storageLocation?: string | null }
  ) => put(`${p(propertyId)}/lost-found/${id}`, body),
  claim: (propertyId: string, id: string, body: { ownerName: string; ownerContact?: string | null; guestId?: string | null }) =>
    post(`${p(propertyId)}/lost-found/${id}/claim`, body),
  return: (propertyId: string, id: string, body: { method: LostItemReturnMethod; trackingNumber?: string | null }) =>
    post(`${p(propertyId)}/lost-found/${id}/return`, body),
  dispose: (propertyId: string, id: string, body: { note: string; beforeHoldEnds: boolean }) =>
    post(`${p(propertyId)}/lost-found/${id}/dispose`, body),
};

export const staysApi = {
  list: (propertyId: string, params: ListStaysParams = {}) =>
    getPaged<StayDto>(`${p(propertyId)}/stays`, clean({ page: 1, pageSize: 100, ...params })),
  create: (propertyId: string, body: UpsertStayRequest) => post<{ id: string }>(`${p(propertyId)}/stays`, body),
  update: (propertyId: string, id: string, body: UpsertStayRequest) => put(`${p(propertyId)}/stays/${id}`, body),
  checkIn: (propertyId: string, id: string) => post(`${p(propertyId)}/stays/${id}/check-in`),
  checkOut: (propertyId: string, id: string) => post(`${p(propertyId)}/stays/${id}/check-out`),
  cancel: (propertyId: string, id: string) => post(`${p(propertyId)}/stays/${id}/cancel`),
  noShow: (propertyId: string, id: string) => post(`${p(propertyId)}/stays/${id}/no-show`),
};

export const guestsApi = {
  search: (search: string) => getPaged<GuestDto>('/guests', clean({ search, page: 1, pageSize: 10 })),
  create: (body: UpsertGuestRequest) => post<{ id: string }>('/guests', body),
};

export const propertyAccessApi = {
  mine: () => get<{ allProperties: boolean; propertyIds: string[] }>('/users/me/property-access'),
  get: (userId: string) => get<UserPropertyAccessDto>(`/users/${userId}/property-access`),
  set: (userId: string, body: { allProperties: boolean; propertyIds: string[] }) => put(`/users/${userId}/property-access`, body),
};
