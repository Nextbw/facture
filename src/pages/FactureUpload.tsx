import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AppHeader } from '@/components/AppHeader';
import { InvoiceUploadZone } from '@/components/invoices/InvoiceUploadZone';
import { InvoiceExtractionReview } from '@/components/invoices/InvoiceExtractionReview';
import { useInvoiceUpload } from '@/hooks/useInvoiceUpload';
import { ArrowLeft } from 'lucide-react';

export default function FactureUpload() {
  const navigate = useNavigate();
  const upload = useInvoiceUpload();

  function handleConfirm(values: Record<string, unknown>, items: Array<Record<string, unknown>>) {
    upload.confirmExtraction(values, items);
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="p-6 space-y-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/factures')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Nouvelle facture</h1>
            <p className="text-muted-foreground text-sm">Uploadez un PDF pour extraction automatique</p>
          </div>
        </div>

        {upload.step === 'review' ? (
          <InvoiceExtractionReview
            extractionData={upload.extractionData}
            onConfirm={handleConfirm}
            onCancel={upload.reset}
            isSaving={upload.step as string === 'saving'}
          />
        ) : (
          <InvoiceUploadZone
            step={upload.step}
            progress={upload.progress}
            error={upload.error}
            onUpload={upload.uploadAndExtract}
            onReset={() => {
              upload.reset();
              if (upload.step === 'done' && upload.invoiceId) {
                navigate(`/factures/${upload.invoiceId}`);
              }
            }}
          />
        )}

        {upload.step === 'done' && upload.invoiceId && (
          <div className="flex justify-center">
            <Button onClick={() => navigate(`/factures/${upload.invoiceId}`)}>
              Voir la facture
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
