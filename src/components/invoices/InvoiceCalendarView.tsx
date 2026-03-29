import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, isPast } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Invoice } from '@/types/invoice';
import { cn } from '@/lib/utils';

interface Props {
  invoices: Invoice[];
  month: Date;
}

export function InvoiceCalendarView({ invoices, month }: Props) {
  const navigate = useNavigate();

  const days = useMemo(() => {
    const start = startOfMonth(month);
    const end = endOfMonth(month);
    return eachDayOfInterval({ start, end });
  }, [month]);

  const invoicesByDay = useMemo(() => {
    const map = new Map<string, Invoice[]>();
    invoices.forEach((inv) => {
      if (inv.due_date) {
        const key = inv.due_date;
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(inv);
      }
    });
    return map;
  }, [invoices]);

  const dayNames = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  // Pad start of month to align with day of week
  const firstDay = days[0];
  const startPadding = (firstDay.getDay() + 6) % 7; // Monday = 0

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Échéances - {format(month, 'MMMM yyyy', { locale: fr })}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1">
          {dayNames.map((d) => (
            <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">{d}</div>
          ))}
          {Array.from({ length: startPadding }).map((_, i) => (
            <div key={`pad-${i}`} />
          ))}
          {days.map((day) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const dayInvoices = invoicesByDay.get(dateStr) || [];
            const overdue = dayInvoices.some(inv => isPast(day) && !isToday(day) && inv.status !== 'paye' && inv.status !== 'rejete');

            return (
              <div
                key={dateStr}
                className={cn(
                  'min-h-[80px] p-1 rounded border text-sm',
                  isToday(day) && 'bg-primary/5 border-primary',
                  overdue && 'bg-destructive/5 border-destructive/30',
                  !isToday(day) && !overdue && 'border-transparent hover:border-muted-foreground/20'
                )}
              >
                <div className={cn(
                  'text-xs font-medium mb-1',
                  isToday(day) && 'text-primary',
                  overdue && 'text-destructive',
                )}>
                  {format(day, 'd')}
                </div>
                {dayInvoices.slice(0, 3).map((inv) => (
                  <Badge
                    key={inv.id}
                    variant="outline"
                    className="block text-xs truncate mb-0.5 cursor-pointer hover:bg-accent"
                    onClick={() => navigate(`/factures/${inv.id}`)}
                  >
                    {inv.supplier_name || inv.invoice_number || 'Facture'}
                  </Badge>
                ))}
                {dayInvoices.length > 3 && (
                  <span className="text-xs text-muted-foreground">+{dayInvoices.length - 3}</span>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
