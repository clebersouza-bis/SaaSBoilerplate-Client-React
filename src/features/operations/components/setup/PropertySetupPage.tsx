import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/hooks/useTranslation';
import { OpsPageHeader } from '../PropertyGate';
import { useCurrentProperty } from '../../hooks/useCurrentProperty';
import { PropertiesTab } from './PropertiesTab';
import { LocationsTab, RoomTypesTab, ServiceItemsTab } from './CatalogTabs';
import { RoomsTab } from './RoomsTab';
import { DepartmentsTab } from './DepartmentsTab';

type SetupTab = 'properties' | 'departments' | 'roomTypes' | 'rooms' | 'locations' | 'serviceItems';

// Order follows the natural setup flow: hotel → departments → room types → rooms → areas → services.
const PROPERTY_TABS: SetupTab[] = ['departments', 'roomTypes', 'rooms', 'locations', 'serviceItems'];

export function PropertySetupPage() {
  const { t } = useTranslation();
  const { current } = useCurrentProperty();
  const [tab, setTab] = useState<SetupTab>('properties');

  // Without a hotel only the hotels tab makes sense.
  const activeTab = current ? tab : 'properties';

  return (
    <div className="space-y-6">
      <OpsPageHeader title={t('operations.setup.title')} subtitle={t('operations.setup.subtitle')} icon={Settings2} />

      <Tabs value={activeTab} onValueChange={(v) => setTab(v as SetupTab)}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="properties">{t('operations.setup.tabs.properties')}</TabsTrigger>
          {PROPERTY_TABS.map((value) => (
            <TabsTrigger key={value} value={value} disabled={!current}>
              {t(`operations.setup.tabs.${value}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        <Card className="mt-4">
          <CardContent className="p-4">
            <TabsContent value="properties" className="mt-0">
              <PropertiesTab />
            </TabsContent>
            {current && (
              <>
                <TabsContent value="departments" className="mt-0">
                  <DepartmentsTab propertyId={current.id} />
                </TabsContent>
                <TabsContent value="roomTypes" className="mt-0">
                  <RoomTypesTab propertyId={current.id} />
                </TabsContent>
                <TabsContent value="rooms" className="mt-0">
                  <RoomsTab propertyId={current.id} />
                </TabsContent>
                <TabsContent value="locations" className="mt-0">
                  <LocationsTab propertyId={current.id} />
                </TabsContent>
                <TabsContent value="serviceItems" className="mt-0">
                  <ServiceItemsTab propertyId={current.id} />
                </TabsContent>
              </>
            )}
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}
