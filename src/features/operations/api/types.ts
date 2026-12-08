// Contracts mirrored from ELYON/src/Application/DTOs/Operations/OperationsDtos.cs and
// OperationsRequests.cs. Operations enums are serialized as strings by the backend.

export const ROOM_OCCUPANCY_STATUSES = ['Vacant', 'Occupied', 'DueOut', 'DueIn'] as const;
export type RoomOccupancyStatus = (typeof ROOM_OCCUPANCY_STATUSES)[number];

export const ROOM_HOUSEKEEPING_STATUSES = ['Dirty', 'InProgress', 'Clean', 'Inspected'] as const;
export type RoomHousekeepingStatus = (typeof ROOM_HOUSEKEEPING_STATUSES)[number];

export const LOCATION_TYPES = ['PublicArea', 'BackOfHouse', 'Outdoor', 'Facility', 'Other'] as const;
export type LocationType = (typeof LOCATION_TYPES)[number];

export const TICKET_TYPES = ['Housekeeping', 'Maintenance', 'GuestRequest', 'Complaint', 'Inspection', 'Other'] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

export const TICKET_PRIORITIES = ['Low', 'Normal', 'High', 'Urgent'] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = ['Open', 'InProgress', 'OnHold', 'Done', 'Cancelled'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_SOURCES = ['Staff', 'Phone', 'GuestMessaging', 'Pms', 'Ai', 'Inspection'] as const;
export type TicketSource = (typeof TICKET_SOURCES)[number];

export type TicketActivityType =
  | 'Created'
  | 'DetailsUpdated'
  | 'StatusChanged'
  | 'Assigned'
  | 'PriorityChanged'
  | 'DueDateChanged'
  | 'Comment'
  | 'SlaBreached'
  | 'Escalated';

export interface AddressDto {
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
}

export interface PropertyDto {
  id: string;
  name: string;
  code?: string | null;
  timeZone: string;
  phone?: string | null;
  email?: string | null;
  address?: AddressDto | null;
  isActive: boolean;
  roomCount: number;
  createdAt: string;
}

export interface RoomTypeDto {
  id: string;
  propertyId: string;
  code: string;
  name: string;
  description?: string | null;
  maxOccupancy?: number | null;
  defaultCleaningMinutes?: number | null;
  isActive: boolean;
}

export interface LocationDto {
  id: string;
  propertyId: string;
  name: string;
  code?: string | null;
  floor?: string | null;
  type: LocationType;
  isActive: boolean;
}

export interface DepartmentDto {
  id: string;
  propertyId: string;
  name: string;
  code: string;
  contact?: string | null;
  isActive: boolean;
  memberCount: number;
}

export interface DepartmentMemberDto {
  userId: string;
  name: string;
  email: string;
  isSupervisor: boolean;
  addedAt: string;
}

export interface ServiceItemDto {
  id: string;
  propertyId: string;
  code: string;
  name: string;
  description?: string | null;
  ticketType: TicketType;
  defaultPriority: TicketPriority;
  departmentId: string;
  departmentName: string;
  slaMinutes?: number | null;
  isGuestFacing: boolean;
  isActive: boolean;
}

export interface RoomDto {
  id: string;
  propertyId: string;
  number: string;
  floor?: string | null;
  building?: string | null;
  roomTypeId?: string | null;
  roomTypeCode?: string | null;
  roomTypeName?: string | null;
  occupancyStatus: RoomOccupancyStatus;
  housekeepingStatus: RoomHousekeepingStatus;
  isOutOfOrder: boolean;
  isOutOfService: boolean;
  outOfOrderReason?: string | null;
  doNotDisturb: boolean;
  notes?: string | null;
  statusChangedAt?: string | null;
  isActive: boolean;
}

export interface RoomStatusSummaryDto {
  total: number;
  dirty: number;
  inProgress: number;
  clean: number;
  inspected: number;
  vacant: number;
  occupied: number;
  dueOut: number;
  dueIn: number;
  outOfOrder: number;
  outOfService: number;
  doNotDisturb: number;
}

export interface TicketListItemDto {
  id: string;
  propertyId: string;
  number: number;
  title: string;
  type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  source: TicketSource;
  departmentId: string;
  departmentName: string;
  assignedToUserId?: string | null;
  assignedToName?: string | null;
  roomId?: string | null;
  roomNumber?: string | null;
  locationId?: string | null;
  locationName?: string | null;
  guestId?: string | null;
  guestName?: string | null;
  createdAt: string;
  dueAt?: string | null;
  completedAt?: string | null;
  isOverdue: boolean;
}

export interface TicketActivityDto {
  id: string;
  type: TicketActivityType;
  actorUserId?: string | null;
  actorName?: string | null;
  fromValue?: string | null;
  toValue?: string | null;
  message?: string | null;
  isInternal: boolean;
  createdAt: string;
}

export interface TicketDto extends TicketListItemDto {
  description?: string | null;
  serviceItemId?: string | null;
  serviceItemName?: string | null;
  stayId?: string | null;
  startedAt?: string | null;
  cancelledAt?: string | null;
  resolutionNote?: string | null;
  reopenCount: number;
  version: number;
  activities: TicketActivityDto[];
}

export interface TicketSummaryDto {
  open: number;
  inProgress: number;
  onHold: number;
  overdue: number;
  unassigned: number;
  completedToday: number;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// ---------- Requests ----------

export interface UpsertPropertyRequest {
  name: string;
  code?: string | null;
  timeZone: string;
  phone?: string | null;
  email?: string | null;
  address?: AddressDto | null;
  isActive: boolean;
}

export interface UpsertRoomTypeRequest {
  code: string;
  name: string;
  description?: string | null;
  maxOccupancy?: number | null;
  defaultCleaningMinutes?: number | null;
  isActive: boolean;
}

export interface UpsertLocationRequest {
  name: string;
  code?: string | null;
  floor?: string | null;
  type: LocationType;
  isActive: boolean;
}

export interface UpsertDepartmentRequest {
  name: string;
  code: string;
  contact?: string | null;
  isActive: boolean;
}

export interface UpsertServiceItemRequest {
  code: string;
  name: string;
  description?: string | null;
  ticketType: TicketType;
  defaultPriority: TicketPriority;
  departmentId: string;
  slaMinutes?: number | null;
  isGuestFacing: boolean;
  isActive: boolean;
}

export interface UpsertRoomRequest {
  number: string;
  floor?: string | null;
  building?: string | null;
  roomTypeId?: string | null;
  notes?: string | null;
  isActive: boolean;
}

export interface ListRoomsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  floor?: string;
  roomTypeId?: string;
  housekeepingStatus?: RoomHousekeepingStatus;
  occupancyStatus?: RoomOccupancyStatus;
  outOfOrder?: boolean;
  isActive?: boolean;
}

export type TicketSort = 'created' | 'due' | 'priority';

export interface ListTicketsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  /** Comma-separated statuses, e.g. "Open,InProgress". */
  status?: string;
  activeOnly?: boolean;
  type?: TicketType;
  priority?: TicketPriority;
  departmentId?: string;
  assignedToUserId?: string;
  unassigned?: boolean;
  mine?: boolean;
  overdue?: boolean;
  roomId?: string;
  sort?: TicketSort;
}

export interface CreateTicketRequest {
  serviceItemId?: string | null;
  type?: TicketType | null;
  priority?: TicketPriority | null;
  source: TicketSource;
  departmentId?: string | null;
  assignedToUserId?: string | null;
  title?: string | null;
  description?: string | null;
  roomId?: string | null;
  locationId?: string | null;
  guestId?: string | null;
  stayId?: string | null;
  dueAt?: string | null;
}

export interface UpdateTicketRequest {
  title: string;
  description?: string | null;
  type: TicketType;
  priority: TicketPriority;
  roomId?: string | null;
  locationId?: string | null;
  dueAt?: string | null;
  version?: number | null;
}

export interface AssignTicketRequest {
  departmentId: string;
  userId?: string | null;
}

export type TicketTransition = 'start' | 'hold' | 'complete' | 'cancel' | 'reopen';

// ---- Daily housekeeping (ELYON/src/Application/DTOs/Operations/HousekeepingDtos.cs)

export const CLEANING_TYPES = ['Departure', 'Stayover', 'Vacant'] as const;
export type CleaningType = (typeof CLEANING_TYPES)[number];

export const HOUSEKEEPING_TASK_STATUSES = ['Pending', 'InProgress', 'Cleaned', 'Inspected', 'Skipped'] as const;
export type HousekeepingTaskStatus = (typeof HOUSEKEEPING_TASK_STATUSES)[number];

export interface HousekeepingTaskDto {
  id: string;
  roomId: string;
  roomNumber: string;
  floor: string | null;
  roomTypeName: string | null;
  occupancyStatus: RoomOccupancyStatus;
  roomHousekeepingStatus: RoomHousekeepingStatus;
  doNotDisturb: boolean;
  cleaningType: CleaningType;
  status: HousekeepingTaskStatus;
  isPriority: boolean;
  estimatedMinutes: number;
  assignedToUserId: string | null;
  assignedToName: string | null;
  sequence: number;
  startedAt: string | null;
  cleanedAt: string | null;
  inspectedAt: string | null;
  inspectionNote: string | null;
  reworkCount: number;
  skipReason: string | null;
}

export interface AttendantLoadDto {
  userId: string;
  name: string;
  tasks: number;
  minutes: number;
  done: number;
  remainingMinutes: number;
}

export interface HousekeepingTotalsDto {
  total: number;
  pending: number;
  inProgress: number;
  cleaned: number;
  inspected: number;
  skipped: number;
  unassigned: number;
  totalMinutes: number;
  remainingMinutes: number;
}

export interface HousekeepingBoardDto {
  businessDate: string;
  today: string;
  timeZone: string;
  totals: HousekeepingTotalsDto;
  attendants: AttendantLoadDto[];
  tasks: HousekeepingTaskDto[];
}

export interface HousekeepingAttendantDto {
  userId: string;
  name: string;
  email: string;
  isSupervisor: boolean;
}

export interface GeneratePlanResultDto {
  businessDate: string;
  created: number;
  updated: number;
}

export interface AutoAssignResultDto {
  assigned: number;
  attendants: AttendantLoadDto[];
}

export type HousekeepingAction = 'start' | 'complete' | 'resume';
