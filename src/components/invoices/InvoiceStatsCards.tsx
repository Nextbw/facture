import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, AlertTriangle, CheckCircle, Euro } from 'lucide-react';
import { useInvoiceStats } from '@/hooks/useInvoices';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
}

export function InvoiceStatsCards() {
  const { data: stats, isLoading } = useInvoiceStats();

  const cards = [
    {
      title: 'En attente',
      value: stats?.total_pending ?? 0,
      subtitle: stats ? formatCurrency(stats.total_ttc_pending) : '-',
      icon: Clock,
      color: 'text-amber-500',
      bg: 'bg-amber-50',
    },
    {
      title: 'En retard',
      value: stats?.total_overdue ?? 0,
      subtitle: stats ? formatCurrency(stats.total_ttc_overdue) : '-',
      icon: AlertTriangle,
      color: 'text-red-500',
      bg: 'bg-red-50',
    },
    {
      title: 'Payé ce mois',
      value: stats?.paid_this_month ?? 0,
      subtitle: stats ? formatCurrency(stats.total_ttc_paid_month) : '-',
      icon: CheckCircle,
      color: 'text-green-500',
      bg: 'bg-green-50',
    },
    {
      title: 'Total TTC en cours',
      value: stats ? formatCurrency(stats.total_ttc_pending + stats.total_ttc_overdue) : '-',
      subtitle: `${(stats?.total_pending ?? 0) + (stats?.total_overdue ?? 0)} factures`,
      icon: Euro,
      color: 'text-blue-500',
      bg: 'bg-blue-50',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <div className={`p-2 rounded-lg ${card.bg}`}>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? '...' : card.value}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
