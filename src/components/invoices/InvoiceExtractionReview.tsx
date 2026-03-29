import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { invoiceFormSchema, type InvoiceFormValues } from '@/schemas/invoiceSchema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, AlertTriangle } from 'lucide-react';
import { InvoiceLineItems } from './InvoiceLineItems';
import type { ExtractionData } from '@/types/invoice';
import { useState } from 'react';

interface Props {
  extractionData: ExtractionData | null;
  onConfirm: (values: Record<string, unknown>, items: Array<Record<string, unknown>>) => void;
  onCancel: () => void;
  isSaving: boolean;
}

export function InvoiceExtractionReview({ extractionData, onConfirm, onCancel, isSaving }: Props) {
  const [items, setItems] = useState<Array<Record<string, unknown>>>(
    extractionData?.line_items?.map((li, i) => ({
      description: li.description,
      quantity: li.quantity,
      unit_price: li.unit_price,
      total_ht: li.total_ht,
      product_code: li.product_code || '',
      tva_rate: 20,
      sort_order: i,
    })) ?? []
  );

  const form = useForm<InvoiceFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(invoiceFormSchema) as any,
    defaultValues: {
      invoice_number: extractionData?.invoice_number ?? '',
      supplier_name: extractionData?.supplier_name ?? '',
      invoice_date: extractionData?.invoice_date ?? '',
      due_date: extractionData?.due_date ?? '',
      amount_ht: extractionData?.amount_ht ?? 0,
      amount_tva: extractionData?.amount_tva ?? 0,
      amount_ttc: extractionData?.amount_ttc ?? 0,
      tva_rate: extractionData?.tva_rate ?? 20,
    },
  });

  const confidence = extractionData?.confidence ?? 0;
  const confidencePercent = Math.round(confidence * 100);

  function handleSubmit(values: InvoiceFormValues) {
    onConfirm(values as unknown as Record<string, unknown>, items);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Vérification des données extraites</h2>
        <Badge
          variant="outline"
          className={confidence >= 0.8 ? 'bg-green-50 text-green-700' : confidence >= 0.5 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}
        >
          {confidence >= 0.8 ? <Check className="h-3 w-3 mr-1" /> : <AlertTriangle className="h-3 w-3 mr-1" />}
          Confiance : {confidencePercent}%
        </Badge>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informations principales</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="supplier_name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Fournisseur</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="invoice_number" render={({ field }) => (
                <FormItem>
                  <FormLabel>N° Facture</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="invoice_date" render={({ field }) => (
                <FormItem>
                  <FormLabel>Date facture</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="due_date" render={({ field }) => (
                <FormItem>
                  <FormLabel>Échéance</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Montants</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <FormField control={form.control} name="amount_ht" render={({ field }) => (
                <FormItem>
                  <FormLabel>Montant HT</FormLabel>
                  <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="tva_rate" render={({ field }) => (
                <FormItem>
                  <FormLabel>Taux TVA (%)</FormLabel>
                  <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="amount_tva" render={({ field }) => (
                <FormItem>
                  <FormLabel>Montant TVA</FormLabel>
                  <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="amount_ttc" render={({ field }) => (
                <FormItem>
                  <FormLabel>Montant TTC</FormLabel>
                  <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <InvoiceLineItems items={items} onChange={setItems} />

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Enregistrement...' : 'Confirmer et enregistrer'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
