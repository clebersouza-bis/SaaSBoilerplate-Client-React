import { useCallback, useMemo } from 'react';
import { useAuthStore } from '@/features/auth/stores/auth.store';
import { useCurrentPropertyStore } from '../stores/current-property.store';
import { useProperties } from './useOperationsQueries';
import type { PropertyDto } from '../api/types';

/**
 * Resolves the property the operations screens work on. The choice is remembered per
 * tenant; when it is missing or no longer exists, the first active property is used.
 */
export function useCurrentProperty() {
  const tenantId = useAuthStore((state) => state.user?.tenantId ?? '');
  const stored = useCurrentPropertyStore((state) => state.byTenant[tenantId]);
  const setForTenant = useCurrentPropertyStore((state) => state.setForTenant);
  const propertiesQuery = useProperties();

  const properties = useMemo(() => propertiesQuery.data?.items ?? [], [propertiesQuery.data]);

  const current: PropertyDto | null = useMemo(() => {
    if (properties.length === 0) return null;
    return (
      properties.find((p) => p.id === stored) ??
      properties.find((p) => p.isActive) ??
      properties[0]
    );
  }, [properties, stored]);

  const select = useCallback(
    (propertyId: string) => {
      if (tenantId) setForTenant(tenantId, propertyId);
    },
    [setForTenant, tenantId]
  );

  return {
    properties,
    current,
    propertyId: current?.id ?? null,
    select,
    isLoading: propertiesQuery.isLoading,
    isError: propertiesQuery.isError,
  };
}
