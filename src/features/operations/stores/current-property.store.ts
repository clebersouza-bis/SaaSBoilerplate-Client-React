import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface CurrentPropertyState {
  /** Selected property per tenant: { [tenantId]: propertyId }. */
  byTenant: Record<string, string>;
  setForTenant: (tenantId: string, propertyId: string | null) => void;
}

export const useCurrentPropertyStore = create<CurrentPropertyState>()(
  persist(
    (set) => ({
      byTenant: {},
      setForTenant: (tenantId, propertyId) =>
        set((state) => {
          const next = { ...state.byTenant };
          if (propertyId) next[tenantId] = propertyId;
          else delete next[tenantId];
          return { byTenant: next };
        }),
    }),
    { name: 'elyon.currentProperty' }
  )
);
