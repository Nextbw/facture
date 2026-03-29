import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Invoice, InvoiceFilters, InvoiceStats } from '@/types/invoice';

export function useInvoices(filters: InvoiceFilters = {}) {
  return useQuery({
    queryKey: ['invoices', filters],
    queryFn: async (): Promise<Invoice[]> => {
      let query = supabase
        .from('invoices')
        .select('*, supplier:suppliers(*)')
        .order('created_at', { ascending: false });

      if (filters.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }
      if (filters.supplier_id) {
        query = query.eq('supplier_id', filters.supplier_id);
      }
      if (filters.date_from) {
        query = query.gte('due_date', filters.date_from);
      }
      if (filters.date_to) {
        query = query.lte('due_date', filters.date_to);
      }
      if (filters.search) {
        query = query.or(`invoice_number.ilike.%${filters.search}%,supplier_name.ilike.%${filters.search}%`);
      }
      if (filters.overdue_only) {
        query = query
          .lt('due_date', new Date().toISOString().split('T')[0])
          .not('status', 'in', '("paye","rejete")');
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Invoice[];
    },
  });
}

export function useInvoice(id: string | undefined) {
  return useQuery({
    queryKey: ['invoices', id],
    queryFn: async (): Promise<Invoice> => {
      const { data, error } = await supabase
        .from('invoices')
        .select(`
          *,
          supplier:suppliers(*),
          items:invoice_items(*),
          validations:invoice_validations(
            *,
            validator_profile:profiles!validated_by(*)
          )
        `)
        .eq('id', id!)
        .order('sort_order', { referencedTable: 'invoice_items', ascending: true })
        .order('created_at', { referencedTable: 'invoice_validations', ascending: false })
        .single();
      if (error) throw error;
      return data as Invoice;
    },
    enabled: !!id,
  });
}

export function useInvoiceStats() {
  return useQuery({
    queryKey: ['invoice-stats'],
    queryFn: async (): Promise<InvoiceStats> => {
      const today = new Date().toISOString().split('T')[0];
      const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

      const [pending, overdue, paidMonth] = await Promise.all([
        supabase
          .from('invoices')
          .select('amount_ttc')
          .in('status', ['brouillon', 'soumis', 'valide_manager', 'valide_compta']),
        supabase
          .from('invoices')
          .select('amount_ttc')
          .lt('due_date', today)
          .not('status', 'in', '("paye","rejete")'),
        supabase
          .from('invoices')
          .select('amount_ttc')
          .eq('status', 'paye')
          .gte('payment_date', firstOfMonth),
      ]);

      const sum = (rows: Array<{ amount_ttc: number | null }> | null) =>
        (rows ?? []).reduce((s, r) => s + (r.amount_ttc ?? 0), 0);

      return {
        total_pending: pending.data?.length ?? 0,
        total_overdue: overdue.data?.length ?? 0,
        paid_this_month: paidMonth.data?.length ?? 0,
        total_ttc_pending: sum(pending.data),
        total_ttc_overdue: sum(overdue.data),
        total_ttc_paid_month: sum(paidMonth.data),
      };
    },
  });
}
