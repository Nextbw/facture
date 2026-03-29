import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AppHeader } from '@/components/AppHeader';
import { InvoiceStatsCards } from '@/components/invoices/InvoiceStatsCards';
import { InvoiceFilters } from '@/components/invoices/InvoiceFilters';
import { InvoiceTable } from '@/components/invoices/InvoiceTable';
import { InvoiceCalendarView } from '@/components/invoices/InvoiceCalendarView';
import { useInvoices } from '@/hooks/useInvoices';
import { Plus, CalendarDays, List } from 'lucide-react';
import type { InvoiceFilters as IFilters } from '@/types/invoice';

export default function Factures() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<IFilters>({});
  const { data: invoices = [], isLoading } = useInvoices(filters);
  const [calendarMonth] = useState(new Date());

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="p-6 space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Factures fournisseurs</h1>
            <p className="text-muted-foreground text-sm">Gérez vos factures, validations et paiements</p>
          </div>
          <Button onClick={() => navigate('/factures/nouvelle')}>
            <Plus className="h-4 w-4 mr-2" /> Nouvelle facture
          </Button>
        </div>

        <InvoiceStatsCards />

        <InvoiceFilters filters={filters} onChange={setFilters} />

        <Tabs defaultValue="list">
          <TabsList>
            <TabsTrigger value="list" className="gap-2">
              <List className="h-4 w-4" /> Liste
            </TabsTrigger>
            <TabsTrigger value="calendar" className="gap-2">
              <CalendarDays className="h-4 w-4" /> Calendrier
            </TabsTrigger>
          </TabsList>
          <TabsContent value="list" className="mt-4">
            <InvoiceTable invoices={invoices} isLoading={isLoading} />
          </TabsContent>
          <TabsContent value="calendar" className="mt-4">
            <InvoiceCalendarView invoices={invoices} month={calendarMonth} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
