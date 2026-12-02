import { useTranslation } from '@/hooks/useTranslation';
import { setupApi } from '../../api/operations.api';
import {
  LOCATION_TYPES,
  TICKET_PRIORITIES,
  TICKET_TYPES,
  type LocationDto,
  type LocationType,
  type RoomTypeDto,
  type ServiceItemDto,
  type TicketPriority,
  type TicketType,
} from '../../api/types';
import { useDepartments, useLocations, useRoomTypes, useServiceItems } from '../../hooks/useOperationsQueries';
import { optNum, optStr, str, type FormValues } from '../../utils/form-values';
import { TicketPriorityBadge } from '../OpsBadges';
import { ActiveBadge, CrudSection } from './CrudSection';

export function RoomTypesTab({ propertyId }: { propertyId: string }) {
  const { t } = useTranslation();
  const query = useRoomTypes(propertyId);

  return (
    <CrudSection<RoomTypeDto>
      entityLabel={t('operations.setup.entities.roomType')}
      description={t('operations.setup.roomTypes.description')}
      items={query.data ?? []}
      isLoading={query.isLoading}
      itemName={(x) => x.name}
      emptyText={t('operations.setup.roomTypes.empty')}
      invalidate={[[propertyId, 'room-types'], [propertyId, 'rooms']]}
      columns={[
        { header: t('operations.setup.fields.code'), cell: (x) => <span className="font-mono text-sm">{x.code}</span> },
        { header: t('operations.setup.fields.name'), cell: (x) => x.name },
        {
          header: t('operations.setup.roomTypes.maxOccupancy'),
          cell: (x) => x.maxOccupancy ?? '–',
          className: 'hidden md:table-cell',
        },
        {
          header: t('operations.setup.roomTypes.cleaningMinutes'),
          cell: (x) => (x.defaultCleaningMinutes ? `${x.defaultCleaningMinutes} min` : '–'),
          className: 'hidden md:table-cell',
        },
        { header: t('common.status'), cell: (x) => <ActiveBadge active={x.isActive} /> },
      ]}
      fields={[
        { name: 'code', label: t('operations.setup.fields.code'), type: 'text', required: true, maxLength: 20, uppercase: true, placeholder: 'DBL' },
        { name: 'name', label: t('operations.setup.fields.name'), type: 'text', required: true, maxLength: 100 },
        { name: 'maxOccupancy', label: t('operations.setup.roomTypes.maxOccupancy'), type: 'number', min: 1, max: 20 },
        {
          name: 'defaultCleaningMinutes',
          label: t('operations.setup.roomTypes.cleaningMinutes'),
          type: 'number',
          min: 1,
          max: 600,
          hint: t('operations.setup.roomTypes.cleaningHint'),
        },
        { name: 'description', label: t('operations.setup.fields.description'), type: 'textarea', maxLength: 500 },
        { name: 'isActive', label: t('operations.setup.active'), type: 'switch' },
      ]}
      toValues={(x) => ({
        code: x?.code ?? '',
        name: x?.name ?? '',
        maxOccupancy: x?.maxOccupancy ?? null,
        defaultCleaningMinutes: x?.defaultCleaningMinutes ?? null,
        description: x?.description ?? '',
        isActive: x?.isActive ?? true,
      })}
      onCreate={(v) =>
        setupApi.roomTypes.create(propertyId, {
          code: str(v.code),
          name: str(v.name),
          maxOccupancy: optNum(v.maxOccupancy),
          defaultCleaningMinutes: optNum(v.defaultCleaningMinutes),
          description: optStr(v.description),
          isActive: !!v.isActive,
        })
      }
      onUpdate={(x, v) =>
        setupApi.roomTypes.update(propertyId, x.id, {
          code: str(v.code),
          name: str(v.name),
          maxOccupancy: optNum(v.maxOccupancy),
          defaultCleaningMinutes: optNum(v.defaultCleaningMinutes),
          description: optStr(v.description),
          isActive: !!v.isActive,
        })
      }
      onDelete={(x) => setupApi.roomTypes.remove(propertyId, x.id)}
    />
  );
}

export function LocationsTab({ propertyId }: { propertyId: string }) {
  const { t } = useTranslation();
  const query = useLocations(propertyId);
  const typeOptions = LOCATION_TYPES.map((value) => ({ value, label: t(`operations.enums.locationType.${value}`) }));

  const toRequest = (v: FormValues) => ({
    name: str(v.name),
    code: optStr(v.code),
    floor: optStr(v.floor),
    type: v.type as LocationType,
    isActive: !!v.isActive,
  });

  return (
    <CrudSection<LocationDto>
      entityLabel={t('operations.setup.entities.location')}
      description={t('operations.setup.locations.description')}
      items={query.data ?? []}
      isLoading={query.isLoading}
      itemName={(x) => x.name}
      emptyText={t('operations.setup.locations.empty')}
      invalidate={[[propertyId, 'locations']]}
      columns={[
        { header: t('operations.setup.fields.name'), cell: (x) => <span className="font-medium">{x.name}</span> },
        { header: t('operations.setup.fields.code'), cell: (x) => x.code ?? '–', className: 'hidden md:table-cell' },
        { header: t('operations.setup.fields.floor'), cell: (x) => x.floor ?? '–', className: 'hidden md:table-cell' },
        { header: t('operations.setup.locations.type'), cell: (x) => t(`operations.enums.locationType.${x.type}`) },
        { header: t('common.status'), cell: (x) => <ActiveBadge active={x.isActive} /> },
      ]}
      fields={[
        { name: 'name', label: t('operations.setup.fields.name'), type: 'text', required: true, maxLength: 100 },
        { name: 'code', label: t('operations.setup.fields.code'), type: 'text', maxLength: 20, uppercase: true },
        { name: 'floor', label: t('operations.setup.fields.floor'), type: 'text', maxLength: 20 },
        { name: 'type', label: t('operations.setup.locations.type'), type: 'select', required: true, options: typeOptions },
        { name: 'isActive', label: t('operations.setup.active'), type: 'switch' },
      ]}
      toValues={(x) => ({
        name: x?.name ?? '',
        code: x?.code ?? '',
        floor: x?.floor ?? '',
        type: x?.type ?? 'PublicArea',
        isActive: x?.isActive ?? true,
      })}
      onCreate={(v) => setupApi.locations.create(propertyId, toRequest(v))}
      onUpdate={(x, v) => setupApi.locations.update(propertyId, x.id, toRequest(v))}
      onDelete={(x) => setupApi.locations.remove(propertyId, x.id)}
    />
  );
}

export function ServiceItemsTab({ propertyId }: { propertyId: string }) {
  const { t } = useTranslation();
  const query = useServiceItems(propertyId);
  const departmentsQuery = useDepartments(propertyId);
  const departments = departmentsQuery.data ?? [];

  const toRequest = (v: FormValues) => ({
    code: str(v.code),
    name: str(v.name),
    description: optStr(v.description),
    ticketType: v.ticketType as TicketType,
    defaultPriority: v.defaultPriority as TicketPriority,
    departmentId: str(v.departmentId),
    slaMinutes: optNum(v.slaMinutes),
    isGuestFacing: !!v.isGuestFacing,
    isActive: !!v.isActive,
  });

  return (
    <CrudSection<ServiceItemDto>
      entityLabel={t('operations.setup.entities.serviceItem')}
      description={t('operations.setup.serviceItems.description')}
      items={query.data ?? []}
      isLoading={query.isLoading}
      itemName={(x) => x.name}
      emptyText={
        departments.length === 0 ? t('operations.setup.serviceItems.needDepartments') : t('operations.setup.serviceItems.empty')
      }
      invalidate={[[propertyId, 'service-items']]}
      columns={[
        {
          header: t('operations.setup.fields.name'),
          cell: (x) => (
            <div>
              <div className="font-medium">{x.name}</div>
              <div className="font-mono text-xs text-muted-foreground">{x.code}</div>
            </div>
          ),
        },
        { header: t('operations.setup.serviceItems.department'), cell: (x) => x.departmentName },
        {
          header: t('operations.setup.serviceItems.ticketType'),
          cell: (x) => t(`operations.enums.ticketType.${x.ticketType}`),
          className: 'hidden lg:table-cell',
        },
        { header: t('operations.setup.serviceItems.priority'), cell: (x) => <TicketPriorityBadge priority={x.defaultPriority} /> },
        { header: t('operations.setup.serviceItems.sla'), cell: (x) => (x.slaMinutes ? `${x.slaMinutes} min` : '–') },
        {
          header: t('operations.setup.serviceItems.guestFacing'),
          cell: (x) => (x.isGuestFacing ? t('common.yes') : t('common.no')),
          className: 'hidden lg:table-cell',
        },
        { header: t('common.status'), cell: (x) => <ActiveBadge active={x.isActive} /> },
      ]}
      fields={[
        { name: 'name', label: t('operations.setup.fields.name'), type: 'text', required: true, maxLength: 100, placeholder: t('operations.setup.serviceItems.namePlaceholder') },
        { name: 'code', label: t('operations.setup.fields.code'), type: 'text', required: true, maxLength: 30, uppercase: true, placeholder: 'TOWELS' },
        {
          name: 'departmentId',
          label: t('operations.setup.serviceItems.department'),
          type: 'select',
          required: true,
          options: departments.filter((d) => d.isActive).map((d) => ({ value: d.id, label: d.name })),
        },
        {
          name: 'ticketType',
          label: t('operations.setup.serviceItems.ticketType'),
          type: 'select',
          required: true,
          options: TICKET_TYPES.map((value) => ({ value, label: t(`operations.enums.ticketType.${value}`) })),
        },
        {
          name: 'defaultPriority',
          label: t('operations.setup.serviceItems.priority'),
          type: 'select',
          required: true,
          options: TICKET_PRIORITIES.map((value) => ({ value, label: t(`operations.enums.ticketPriority.${value}`) })),
        },
        {
          name: 'slaMinutes',
          label: t('operations.setup.serviceItems.sla'),
          type: 'number',
          min: 1,
          max: 10080,
          hint: t('operations.setup.serviceItems.slaHint'),
        },
        { name: 'description', label: t('operations.setup.fields.description'), type: 'textarea', maxLength: 500 },
        { name: 'isGuestFacing', label: t('operations.setup.serviceItems.guestFacing'), type: 'switch' },
        { name: 'isActive', label: t('operations.setup.active'), type: 'switch' },
      ]}
      toValues={(x) => ({
        name: x?.name ?? '',
        code: x?.code ?? '',
        departmentId: x?.departmentId ?? departments.find((d) => d.isActive)?.id ?? '',
        ticketType: x?.ticketType ?? 'GuestRequest',
        defaultPriority: x?.defaultPriority ?? 'Normal',
        slaMinutes: x?.slaMinutes ?? null,
        description: x?.description ?? '',
        isGuestFacing: x?.isGuestFacing ?? true,
        isActive: x?.isActive ?? true,
      })}
      onCreate={(v) => setupApi.serviceItems.create(propertyId, toRequest(v))}
      onUpdate={(x, v) => setupApi.serviceItems.update(propertyId, x.id, toRequest(v))}
      onDelete={(x) => setupApi.serviceItems.remove(propertyId, x.id)}
    />
  );
}
