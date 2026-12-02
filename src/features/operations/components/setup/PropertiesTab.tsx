import { useTranslation } from '@/hooks/useTranslation';
import { propertiesApi } from '../../api/operations.api';
import type { PropertyDto, UpsertPropertyRequest } from '../../api/types';
import { useCurrentProperty } from '../../hooks/useCurrentProperty';
import { optStr, str, type FormValues } from '../../utils/form-values';
import { ActiveBadge, CrudSection } from './CrudSection';
import type { FieldDef } from './EntityFormDialog';

const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

function toRequest(v: FormValues): UpsertPropertyRequest {
  const address = {
    line1: optStr(v.line1),
    line2: optStr(v.line2),
    city: optStr(v.city),
    state: optStr(v.state),
    postalCode: optStr(v.postalCode),
    country: optStr(v.country),
  };
  return {
    name: str(v.name),
    code: optStr(v.code),
    timeZone: str(v.timeZone),
    phone: optStr(v.phone),
    email: optStr(v.email),
    address: Object.values(address).some(Boolean) ? address : null,
    isActive: !!v.isActive,
  };
}

export function PropertiesTab() {
  const { t } = useTranslation();
  const { properties, isLoading, current, select } = useCurrentProperty();

  const fields: FieldDef[] = [
    { name: 'name', label: t('operations.setup.fields.name'), type: 'text', required: true, maxLength: 200 },
    { name: 'code', label: t('operations.setup.fields.code'), type: 'text', maxLength: 20, uppercase: true },
    {
      name: 'timeZone',
      label: t('operations.setup.properties.timeZone'),
      type: 'timezone',
      required: true,
      hint: t('operations.setup.properties.timeZoneHint'),
    },
    { name: 'phone', label: t('operations.setup.properties.phone'), type: 'text', maxLength: 50 },
    { name: 'email', label: t('operations.setup.properties.email'), type: 'email', maxLength: 256 },
    { name: 'line1', label: t('operations.setup.properties.line1'), type: 'text', maxLength: 200, wide: true },
    { name: 'line2', label: t('operations.setup.properties.line2'), type: 'text', maxLength: 200, wide: true },
    { name: 'city', label: t('operations.setup.properties.city'), type: 'text', maxLength: 100 },
    { name: 'state', label: t('operations.setup.properties.state'), type: 'text', maxLength: 100 },
    { name: 'postalCode', label: t('operations.setup.properties.postalCode'), type: 'text', maxLength: 20 },
    { name: 'country', label: t('operations.setup.properties.country'), type: 'text', maxLength: 100 },
    { name: 'isActive', label: t('operations.setup.active'), type: 'switch' },
  ];

  return (
    <CrudSection<PropertyDto>
      entityLabel={t('operations.setup.entities.property')}
      description={t('operations.setup.properties.description')}
      items={properties}
      isLoading={isLoading}
      itemName={(p) => p.name}
      emptyText={t('operations.setup.properties.empty')}
      invalidate={[['properties']]}
      columns={[
        {
          header: t('operations.setup.fields.name'),
          cell: (p) => (
            <div>
              <div className="font-medium">
                {p.name}
                {current?.id === p.id && (
                  <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
                    {t('operations.setup.properties.current')}
                  </span>
                )}
              </div>
              {p.code && <div className="text-xs text-muted-foreground">{p.code}</div>}
            </div>
          ),
        },
        { header: t('operations.setup.properties.timeZone'), cell: (p) => p.timeZone, className: 'hidden md:table-cell' },
        { header: t('operations.setup.properties.rooms'), cell: (p) => p.roomCount },
        { header: t('common.status'), cell: (p) => <ActiveBadge active={p.isActive} /> },
      ]}
      fields={fields}
      toValues={(p) => ({
        name: p?.name ?? '',
        code: p?.code ?? '',
        timeZone: p?.timeZone ?? browserTimeZone(),
        phone: p?.phone ?? '',
        email: p?.email ?? '',
        line1: p?.address?.line1 ?? '',
        line2: p?.address?.line2 ?? '',
        city: p?.address?.city ?? '',
        state: p?.address?.state ?? '',
        postalCode: p?.address?.postalCode ?? '',
        country: p?.address?.country ?? '',
        isActive: p?.isActive ?? true,
      })}
      onCreate={async (v) => {
        const created = await propertiesApi.create(toRequest(v));
        // The first hotel becomes the working one right away.
        if (!current && created?.id) select(created.id);
        return created;
      }}
      onUpdate={(p, v) => propertiesApi.update(p.id, toRequest(v))}
      onDelete={(p) => propertiesApi.remove(p.id)}
    />
  );
}
