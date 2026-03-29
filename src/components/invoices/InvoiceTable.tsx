import { useNavigate } from 'react-router-dom';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { InvoiceStatusBadge } from './InvoiceStatusBadge';
import { Eye, FileText } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { Invoice } from '@/types/invoice';
import { cn } from '@/lib/utils';

interface Props {
  invoices: Invoice[];
  isLoading: boolean;
}

function formatCurrency(amount: number | null) {
  if (amount === null) return '-';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
}

function formatDate(date: string | null) {
  if (!date) return '-';
  return format(new Date(date), 'dd MMM yyyy', { locale: fr });
}

function isOverdue(dueDate: string | null, status: string) {
  if (!dueDate || status === 'paye' || status === 'rejete') return false;
  const d = new Date(dueDate);
  return isPast(d) && !isToday(d);
}

export function InvoiceTable({ invoices, isLoading }: Props) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        Chargement des factures...
      </div>
    );
  }

  if (invoices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <FileText className="h-12 w-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">Aucune facture</p>
        <p className="text-sm">Commencez par uploader une facture fournisseur</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[140px]">N° Facture</TableHead>
            <TableHead>Fournisseur</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Échéance</TableHead>
            <TableHead className="text-right">Montant TTC</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="w-[80px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => {
            const overdue = isOverdue(invoice.due_date, invoice.status);
            return (
              <TableRow
                key={invoice.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => navigate(`/factures/${invoice.id}`)}
              >
                <TableCell className="font-mono font-medium">
                  {invoice.invoice_number || '-'}
                </TableCell>
                <TableCell>{invoice.supplier_name || '-'}</TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(invoice.invoice_date)}
                </TableCell>
                <TableCell className={cn(overdue && 'text-red-500 font-medium')}>
                  {formatDate(invoice.due_date)}
                  {overdue && <span className="ml-1 text-xs">(en retard)</span>}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(invoice.amount_ttc)}
                </TableCell>
                <TableCell>
                  <InvoiceStatusBadge status={invoice.status} />
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); navigate(`/factures/${invoice.id}`); }}>
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
