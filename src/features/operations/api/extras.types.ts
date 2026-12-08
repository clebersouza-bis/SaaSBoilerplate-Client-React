// Types for notifications, photos, lost & found, front desk and hotel access.

export type NotificationType =
  | 'TicketAssigned'
  | 'TicketOverdue'
  | 'TicketEscalated'
  | 'RoomReadyForInspection'
  | 'InspectionFailed'
  | 'LostItemLogged'
  | 'General';

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  link?: string | null;
  propertyId?: string | null;
  ticketId?: string | null;
  housekeepingTaskId?: string | null;
  createdAt: string;
  readAt?: string | null;
}

export interface NotificationFeedDto {
  unreadCount: number;
  items: NotificationDto[];
}

export type AttachmentOwnerType = 'Ticket' | 'HousekeepingTask' | 'LostItem';

export interface AttachmentDto {
  id: string;
  ownerType: AttachmentOwnerType;
  ownerId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  caption?: string | null;
  isImage: boolean;
  url: string;
  uploadedByUserId?: string | null;
  uploadedByName?: string | null;
  createdAt: string;
}

export const LOST_ITEM_CATEGORIES = [
  'Electronics',
  'Jewelry',
  'Documents',
  'Money',
  'Keys',
  'Eyewear',
  'Clothing',
  'Toiletries',
  'Toys',
  'Other',
] as const;
export type LostItemCategory = (typeof LOST_ITEM_CATEGORIES)[number];
export type LostItemStatus = 'Stored' | 'Claimed' | 'Returned' | 'Disposed';
export type LostItemReturnMethod = 'PickedUp' | 'Shipped';

export interface LostItemDto {
  id: string;
  number: number;
  tag: string;
  category: LostItemCategory;
  description: string;
  isValuable: boolean;
  status: LostItemStatus;
  foundAt: string;
  foundByUserId?: string | null;
  foundByName?: string | null;
  roomId?: string | null;
  roomNumber?: string | null;
  locationId?: string | null;
  locationName?: string | null;
  foundWhere?: string | null;
  storageLocation?: string | null;
  guestId?: string | null;
  guestName?: string | null;
  ownerName?: string | null;
  ownerContact?: string | null;
  holdUntil: string;
  holdExpired: boolean;
  claimedAt?: string | null;
  returnedAt?: string | null;
  returnMethod?: LostItemReturnMethod | null;
  trackingNumber?: string | null;
  disposedAt?: string | null;
  disposalNote?: string | null;
  photoCount: number;
  version: number;
}

export interface LostFoundSummaryDto {
  stored: number;
  claimed: number;
  holdExpired: number;
  valuablesOpen: number;
  loggedToday: number;
}

export interface ListLostItemsParams {
  status?: string;
  category?: LostItemCategory;
  holdExpired?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface LogLostItemRequest {
  category: LostItemCategory;
  description: string;
  isValuable?: boolean | null;
  roomId?: string | null;
  locationId?: string | null;
  foundWhere?: string | null;
  storageLocation?: string | null;
}

export type StayStatus = 'Reserved' | 'InHouse' | 'CheckedOut' | 'Cancelled' | 'NoShow';

export interface StayDto {
  id: string;
  propertyId: string;
  guestId: string;
  guestName: string;
  guestIsVip: boolean;
  roomId?: string | null;
  roomNumber?: string | null;
  arrivalDate: string;
  departureDate: string;
  status: StayStatus;
  adults: number;
  children: number;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
  externalReservationRef?: string | null;
  source: string;
  notes?: string | null;
}

export interface ListStaysParams {
  page?: number;
  pageSize?: number;
  status?: StayStatus;
  guestId?: string;
  roomId?: string;
  arrivalDate?: string;
  departureDate?: string;
  onDate?: string;
}

export interface UpsertStayRequest {
  guestId: string;
  roomId?: string | null;
  arrivalDate: string;
  departureDate: string;
  adults: number;
  children: number;
  externalReservationRef?: string | null;
  notes?: string | null;
}

export interface GuestDto {
  id: string;
  firstName: string;
  lastName?: string | null;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  language?: string | null;
  isVip: boolean;
  notes?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface UpsertGuestRequest {
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  language?: string | null;
  isVip: boolean;
  notes?: string | null;
  isActive: boolean;
}

export interface UserPropertyAccessDto {
  userId: string;
  allProperties: boolean;
  propertyIds: string[];
}
