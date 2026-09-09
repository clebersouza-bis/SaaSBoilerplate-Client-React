// features/dashboard/components/DashboardPage.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, UserCheck, DollarSign, TrendingUp, Activity } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useCustomers } from '@/features/customers/hooks/useCustomers';

export function DashboardPage() {
  const { t } = useTranslation();

  // Real data: pageSize 1000 mirrors the same client-side aggregation CustomersPage uses,
  // since the API doesn't expose server-side active/inactive counts.
  const { data: customersData, isLoading } = useCustomers({ page: 1, pageSize: 1000 });
  const customers = customersData?.items || [];
  const totalCustomers = customersData?.total ?? customers.length;
  const activeCustomers = customers.filter((c) => c.isActive).length;

  const stats = [
    {
      title: t('stats.totalCustomers'),
      value: isLoading ? '—' : totalCustomers.toLocaleString(),
      icon: Users,
      color: 'text-blue-600',
      available: true,
    },
    {
      title: t('stats.activeCustomers'),
      value: isLoading ? '—' : activeCustomers.toLocaleString(),
      icon: UserCheck,
      color: 'text-green-600',
      available: true,
    },
    {
      title: t('dashboard.totalRevenue'),
      icon: DollarSign,
      color: 'text-muted-foreground',
      available: false,
    },
    {
      title: t('dashboard.conversionRate'),
      icon: TrendingUp,
      color: 'text-muted-foreground',
      available: false,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('dashboard.title')}</h1>
        <p className="text-muted-foreground">{t('dashboard.subtitle')}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className={!stat.available ? 'border-dashed' : undefined}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              {stat.available ? (
                <div className="text-2xl font-bold">{stat.value}</div>
              ) : (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  {t('dashboard.comingSoon')}
                </Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts and Tables Area */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {t('dashboard.revenueOverview')}
              <Badge variant="outline" className="text-xs text-muted-foreground">
                {t('dashboard.comingSoon')}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center border rounded-lg border-dashed">
              <p className="text-muted-foreground text-sm">{t('dashboard.chartNotAvailable')}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>{t('dashboard.recentActivity')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <Activity className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{t('dashboard.noActivityYet')}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
