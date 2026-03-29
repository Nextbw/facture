import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import type { InvoiceStatus, ValidationAction } from '@/types/invoice';
import type { InvoiceFormValues } from '@/schemas/invoiceSchema';

export function useCreateInvoice() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (values: Partial<InvoiceFormValues> & { file_path?: string; file_name?: string; original_file_name?: string; file_size?: number }) => {
      const { data, error } = await supabase
        .from('invoices')
        .insert({ ...values, uploaded_by: user!.id, status: 'brouillon' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...values }: InvoiceFormValues & { id: string }) => {
      const { data, error } = await supabase
        .from('invoices')
        .update({ ...values, extraction_reviewed: true })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoices', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });
}

interface TransitionParams {
  invoiceId: string;
  action: ValidationAction;
  fromStatus: InvoiceStatus;
  toStatus: InvoiceStatus;
  comment?: string;
  paymentReference?: string;
}

export function useTransitionInvoice() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ invoiceId, action, fromStatus, toStatus, comment, paymentReference }: TransitionParams) => {
      // Insert validation record
      const { error: valError } = await supabase
        .from('invoice_validations')
        .insert({
          invoice_id: invoiceId,
          action,
          from_status: fromStatus,
          to_status: toStatus,
          comment: comment || null,
          validated_by: user!.id,
        });
      if (valError) throw valError;

      // Update invoice status
      const updateData: Record<string, unknown> = { status: toStatus };
      if (toStatus === 'paye') {
        updateData.payment_date = new Date().toISOString().split('T')[0];
        if (paymentReference) updateData.payment_reference = paymentReference;
      }

      const { data, error } = await supabase
        .from('invoices')
        .update(updateData)
        .eq('id', invoiceId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoices', variables.invoiceId] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['invoice-stats'] });
    },
  });
}

export function useSaveInvoiceItems() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ invoiceId, items }: { invoiceId: string; items: Array<{ description: string; quantity: number; unit_price: number | null; total_ht: number | null; tva_rate: number | null; product_code: string | null; sort_order: number }> }) => {
      // Delete existing items
      await supabase.from('invoice_items').delete().eq('invoice_id', invoiceId);
      // Insert new items
      if (items.length > 0) {
        const { error } = await supabase
          .from('invoice_items')
          .insert(items.map(item => ({ ...item, invoice_id: invoiceId })));
        if (error) throw error;
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['invoices', variables.invoiceId] });
    },
  });
}
