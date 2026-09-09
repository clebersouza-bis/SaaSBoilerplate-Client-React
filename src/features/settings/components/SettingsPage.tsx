import * as React from 'react';
import {
  Settings as SettingsIcon,
  Users,
  Shield,
  Terminal,
  CreditCard,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/lib/utils';

const UsersManagement = React.lazy(() =>
  import('./UsersManagement').then((module) => ({ default: module.UsersManagement }))
);
const RolesManagement = React.lazy(() =>
  import('./RolesManagement').then((module) => ({ default: module.RolesManagement }))
);
const SystemSettings = React.lazy(() =>
  import('./SystemSettings').then((module) => ({ default: module.SystemSettings }))
);
const BillingPage = React.lazy(() =>
  import('@/features/billing/components/BillingPage').then((module) => ({ default: module.BillingPage }))
);

const settingsSections = [
  {
    id: 'users',
    label: 'settings.users',
    description: 'settings.usersDescription',
    icon: Users,
    iconColor: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
    activeBgColor: 'bg-blue-500/20',
  },
  {
    id: 'roles',
    label: 'settings.roles',
    description: 'settings.rolesDescription',
    icon: Shield,
    iconColor: 'text-purple-500',
    bgColor: 'bg-purple-500/10',
    activeBgColor: 'bg-purple-500/20',
  },
  {
    id: 'system',
    label: 'settings.system',
    description: 'settings.systemDescription',
    icon: Terminal,
    iconColor: 'text-orange-500',
    bgColor: 'bg-orange-500/10',
    activeBgColor: 'bg-orange-500/20',
  },
  {
    id: 'billing',
    label: 'settings.billing',
    description: 'settings.billingDescription',
    icon: CreditCard,
    iconColor: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10',
    activeBgColor: 'bg-emerald-500/20',
  },
] as const;

interface SettingsPageProps {
  initialTab?: string;
}

function SettingsTabFallback() {
  return (
    <Card className="border-border bg-card/60 shadow-sm">
      <CardHeader className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </CardContent>
    </Card>
  );
}

export function SettingsPage({ initialTab = 'users' }: SettingsPageProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = React.useState(initialTab);
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  React.useEffect(() => {
    const requestedTab = new URLSearchParams(window.location.search).get('tab');
    if (requestedTab && settingsSections.some((section) => section.id === requestedTab)) {
      setActiveTab(requestedTab);
      return;
    }

    setActiveTab(initialTab);
  }, [initialTab]);

  const activeSection = settingsSections.find((section) => section.id === activeTab);

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'roles':
        return <RolesManagement />;
      case 'system':
        return <SystemSettings />;
      case 'billing':
        return <BillingPage />;
      case 'users':
      default:
        return <UsersManagement />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-3 py-4 sm:px-4 sm:py-6 lg:px-6">
        {!isMobile && (
          <div className="mb-6 space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <SettingsIcon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {t('settings.title')}
                  </h1>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1">
          {!isMobile && (
            <Card className="mb-6 border-border bg-card/50 shadow-sm backdrop-blur-sm">
              <CardContent className="p-4 lg:p-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid grid-cols-4 gap-3 rounded-lg bg-background p-2">
                    {settingsSections.map((section) => (
                      <TabsTrigger
                        key={section.id}
                        value={section.id}
                        className={cn(
                          'relative flex items-center justify-center gap-3 rounded-md px-4 py-3 transition-all',
                          'data-[state=active]:shadow-sm',
                          activeTab === section.id
                            ? `${section.activeBgColor} text-foreground`
                            : 'hover:bg-muted/50'
                        )}
                      >
                        <div
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-lg',
                            activeTab === section.id ? section.activeBgColor : section.bgColor
                          )}
                        >
                          <section.icon
                            className={cn(
                              'h-4 w-4',
                              activeTab === section.id ? section.iconColor : 'text-muted-foreground'
                            )}
                          />
                        </div>
                        <span className="font-medium">{t(section.label)}</span>
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </CardContent>
            </Card>
          )}

          {isMobile && (
            <div className="mb-6">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="mb-4 grid w-full grid-cols-4 rounded-lg bg-background p-1">
                  {settingsSections.map((section) => (
                    <TabsTrigger
                      key={section.id}
                      value={section.id}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-md px-1 py-2',
                        'data-[state=active]:shadow-sm',
                        activeTab === section.id ? section.activeBgColor : 'hover:bg-muted/50'
                      )}
                    >
                      <section.icon
                        className={cn(
                          'h-4 w-4',
                          activeTab === section.id ? section.iconColor : 'text-muted-foreground'
                        )}
                      />
                      <span
                        className={cn(
                          'text-xs font-medium',
                          activeTab === section.id ? 'text-foreground' : 'text-muted-foreground'
                        )}
                      >
                        {t(section.label)}
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">{t(activeSection?.label || '')}</h2>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsContent value={activeTab} forceMount className="m-0">
                <React.Suspense fallback={<SettingsTabFallback />}>
                  {renderActiveTab()}
                </React.Suspense>
              </TabsContent>
            </Tabs>
          </div>

          {!isMobile && (
            <div className="mt-8 text-center">
              <Separator className="mb-4" />
              <div className="space-y-1 text-xs text-muted-foreground">
                <p className="text-sm">
                  BIS Core Settings • v1.0.0 • {t('settings.lastUpdated')}:{' '}
                  {new Date().toLocaleDateString()}
                </p>
                <p className="text-[10px] lg:text-xs">{t('settings.auditNote')}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
