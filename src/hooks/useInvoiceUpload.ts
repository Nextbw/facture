import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useCreateInvoice, useUpdateInvoice, useSaveInvoiceItems } from './useInvoiceMutations';
import type { ExtractionData } from '@/types/invoice';

type UploadStep = 'idle' | 'uploading' | 'extracting' | 'review' | 'saving' | 'done' | 'error';

interface UploadState {
  step: UploadStep;
  progress: number;
  invoiceId: string | null;
  extractionData: ExtractionData | null;
  error: string | null;
  filePath: string | null;
}

const ANTHROPIC_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;

async function extractWithClaude(file: File): Promise<ExtractionData | null> {
  if (!ANTHROPIC_API_KEY) {
    console.warn('No VITE_ANTHROPIC_API_KEY set, skipping OCR extraction');
    return null;
  }

  const arrayBuffer = await file.arrayBuffer();
  const base64 = btoa(
    new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
  );

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20241022',
      max_tokens: 2048,
      system: `Tu es un assistant spécialisé dans l'extraction de données de factures fournisseurs.
Analyse le document PDF fourni et extrais les informations au format JSON strict.
Ne retourne QUE du JSON valide, sans texte autour.

Format attendu:
{
  "supplier_name": "Nom du fournisseur",
  "invoice_number": "Numéro de facture",
  "invoice_date": "YYYY-MM-DD",
  "due_date": "YYYY-MM-DD",
  "amount_ht": 0.00,
  "amount_tva": 0.00,
  "amount_ttc": 0.00,
  "tva_rate": 20.00,
  "line_items": [
    { "description": "Description", "quantity": 1, "unit_price": 0.00, "total_ht": 0.00, "product_code": "REF123" }
  ],
  "confidence": 0.95
}

Règles:
- Dates au format YYYY-MM-DD
- Montants en nombres décimaux (pas de symbole €)
- Si un champ n'est pas trouvé, utilise null
- Score de confiance entre 0 et 1
- Extrais toutes les lignes de facture visibles`,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: base64 },
            },
            {
              type: 'text',
              text: 'Extrais les données de cette facture fournisseur au format JSON.',
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Claude API error:', response.status, errText);
    return null;
  }

  const result = await response.json();
  const textContent = result.content?.find((c: { type: string }) => c.type === 'text')?.text;
  if (!textContent) return null;

  try {
    const jsonStr = textContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(jsonStr) as ExtractionData;
  } catch {
    console.error('Failed to parse extraction result:', textContent);
    return null;
  }
}

export function useInvoiceUpload() {
  const { user } = useAuth();
  const createInvoice = useCreateInvoice();
  const updateInvoice = useUpdateInvoice();
  const saveItems = useSaveInvoiceItems();

  const [state, setState] = useState<UploadState>({
    step: 'idle',
    progress: 0,
    invoiceId: null,
    extractionData: null,
    error: null,
    filePath: null,
  });

  async function uploadAndExtract(file: File) {
    if (!user) return;
    if (file.size > 10 * 1024 * 1024) {
      setState(s => ({ ...s, step: 'error', error: 'Fichier trop volumineux (max 10 Mo)' }));
      return;
    }
    if (file.type !== 'application/pdf') {
      setState(s => ({ ...s, step: 'error', error: 'Seuls les fichiers PDF sont acceptés' }));
      return;
    }

    try {
      // Step 1: Upload to storage
      setState({ step: 'uploading', progress: 20, invoiceId: null, extractionData: null, error: null, filePath: null });
      const now = new Date();
      const filePath = `${user.id}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${Date.now()}_${file.name}`;

      const { error: uploadError } = await supabase.storage
        .from('invoices')
        .upload(filePath, file, { contentType: 'application/pdf' });
      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        throw new Error(`Upload storage: ${uploadError.message}`);
      }

      // Step 2: Create DB record
      setState(s => ({ ...s, progress: 40 }));
      const invoice = await createInvoice.mutateAsync({
        file_path: filePath,
        file_name: file.name,
        original_file_name: file.name,
        file_size: file.size,
      });

      // Step 3: Extract data via Claude API (client-side)
      setState(s => ({ ...s, step: 'extracting', progress: 60, invoiceId: invoice.id, filePath }));
      const extractionData = await extractWithClaude(file);

      if (extractionData) {
        // Update invoice with extraction data
        await supabase
          .from('invoices')
          .update({
            extraction_data: extractionData as unknown as Record<string, unknown>,
            extraction_confidence: extractionData.confidence,
            supplier_name: extractionData.supplier_name,
            invoice_number: extractionData.invoice_number,
            invoice_date: extractionData.invoice_date,
            due_date: extractionData.due_date,
            amount_ht: extractionData.amount_ht,
            amount_tva: extractionData.amount_tva,
            amount_ttc: extractionData.amount_ttc,
            tva_rate: extractionData.tva_rate,
          })
          .eq('id', invoice.id);
      }

      setState(s => ({ ...s, step: 'review', progress: 80, extractionData }));
    } catch (err) {
      console.error('Upload pipeline error:', err);
      setState(s => ({
        ...s,
        step: 'error',
        error: err instanceof Error ? err.message : "Erreur lors de l'upload",
      }));
    }
  }

  async function confirmExtraction(values: Record<string, unknown>, items: Array<Record<string, unknown>>) {
    if (!state.invoiceId) return;

    try {
      setState(s => ({ ...s, step: 'saving', progress: 90 }));

      await updateInvoice.mutateAsync({
        id: state.invoiceId,
        ...(values as { invoice_number: string; supplier_name: string; invoice_date: string; due_date: string; amount_ht: number; amount_tva: number; amount_ttc: number; tva_rate: number }),
      });

      if (items.length > 0) {
        await saveItems.mutateAsync({
          invoiceId: state.invoiceId,
          items: items.map((item, i) => ({
            description: item.description as string,
            quantity: item.quantity as number,
            unit_price: (item.unit_price as number) ?? null,
            total_ht: (item.total_ht as number) ?? null,
            tva_rate: (item.tva_rate as number) ?? null,
            product_code: (item.product_code as string) ?? null,
            sort_order: i,
          })),
        });
      }

      // Rename file based on extraction
      if (state.filePath && values.supplier_name && values.invoice_number) {
        const newName = `${(values.supplier_name as string).replace(/[^a-zA-Z0-9]/g, '_')}_${values.invoice_number}_${values.invoice_date || 'nd'}.pdf`;
        const newPath = state.filePath.replace(/[^/]+$/, newName);

        const { data: fileData } = await supabase.storage.from('invoices').download(state.filePath);
        if (fileData) {
          await supabase.storage.from('invoices').upload(newPath, fileData, { contentType: 'application/pdf' });
          await supabase.storage.from('invoices').remove([state.filePath]);
          await supabase.from('invoices').update({ file_path: newPath, file_name: newName }).eq('id', state.invoiceId);
        }
      }

      setState(s => ({ ...s, step: 'done', progress: 100 }));
    } catch (err) {
      setState(s => ({
        ...s,
        step: 'error',
        error: err instanceof Error ? err.message : 'Erreur lors de la sauvegarde',
      }));
    }
  }

  function reset() {
    setState({ step: 'idle', progress: 0, invoiceId: null, extractionData: null, error: null, filePath: null });
  }

  return { ...state, uploadAndExtract, confirmExtraction, reset };
}
