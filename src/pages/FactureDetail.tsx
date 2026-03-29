import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { AppHeader } from '@/components/AppHeader';
import { InvoiceStatusBadge } from '@/components/invoices/InvoiceStatusBadge';
import { InvoicePdfViewer } from '@/components/invoices/InvoicePdfViewer';
import { InvoiceLineItems } from '@/components/invoices/InvoiceLineItems';
import { InvoiceValidationPanel } from '@/components/invoices/InvoiceValidationPanel';
import { InvoiceValidationHistory } from '@/components/invoices/InvoiceValidationHistory';
import { useInvoice } from '@/hooks/useInvoices';
import { ArrowLeft, FileText, Calendar, Building2, Hash, Euro } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

function formatCurrency(amount: number | null) {
  if (amount === null) return '-';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
}

function formatDate(date: string | null) {
  if (!date) return '-';
  return format(new Date(date), 'dd MMMM yyyy', { locale: fr });
}

export default function FactureDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: invoice, isLoading } = useInvoice(id);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="p-6 max-w-7xl mx-auto">
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            Chargement...
          </div>
        </main>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <main className="p-6 max-w-7xl mx-auto text-center py-20">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <p className="text-lg">Facture introuvable</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/factures')}>
            Retour aux factures
          </Button>
        </main>
      </div>
    );
  }

  const items = (invoice.items || []).map(item => ({
    description: item.description,
    quantity: item.quantity,
    unit_price: item.unit_price,
    total_ht: item.total_ht,
    product_code: item.product_code,
    tva_rate: item.tva_rate,
    sort_order: item.sort_order,
  }));

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/factures')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">
                Facture {invoice.invoice_number || '(sans numéro)'}
              </h1>
              <InvoiceStatusBadge status={invoice.status} />
            </div>
            <p className="text-muted-foreground text-sm">
              {invoice.supplier_name || 'Fournisseur inconnu'} - Reçue le {formatDate(invoice.received_date)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: PDF Viewer */}
          <InvoicePdfViewer filePath={invoice.file_path} fileName={invoice.file_name} />

          {/* Right: Details + Actions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Détails de la facture</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Fournisseur</p>
                      <p className="font-medium">{invoice.supplier_name || '-'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">N° Facture</p>
                      <p className="font-mono font-medium">{invoice.invoice_number || '-'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Date facture</p>
                      <p className="font-medium">{formatDate(invoice.invoice_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Échéance</p>
                      <p className="font-medium">{formatDate(invoice.due_date)}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-3 gap-4">
                  <div className="flex items-center gap-2">
                    <Euro className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Montant HT</p>
                      <p className="font-medium">{formatCurrency(invoice.amount_ht)}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">TVA ({invoice.tva_rate}%)</p>
                    <p className="font-medium">{formatCurrency(invoice.amount_tva)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">TTC</p>
                    <p className="text-lg font-bold">{formatCurrency(invoice.amount_ttc)}</p>
                  </div>
                </div>

                {invoice.payment_reference && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-xs text-muted-foreground">Référence paiement</p>
                      <p className="font-mono">{invoice.payment_reference}</p>
                    </div>
                  </>
                )}

                {invoice.notes && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-xs text-muted-foreground">Notes</p>
                      <p className="text-sm">{invoice.notes}</p>
                    </div>
                  </>
                )}

                {invoice.extraction_confidence !== null && (
                  <>
                    <Separator />
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>Confiance extraction : {Math.round((invoice.extraction_confidence ?? 0) * 100)}%</span>
                      <span>|</span>
                      <span>{invoice.extraction_reviewed ? 'Vérifié manuellement' : 'Non vérifié'}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <InvoiceValidationPanel invoice={invoice} />
          </div>
        </div>

        {items.length > 0 && (
          <InvoiceLineItems items={items} onChange={() => {}} readOnly />
        )}

        <InvoiceValidationHistory validations={invoice.validations || []} />
      </main>
    </div>
  );
}
