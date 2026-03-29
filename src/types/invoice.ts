export type InvoiceStatus = 'brouillon' | 'soumis' | 'valide_manager' | 'valide_compta' | 'paye' | 'rejete';

export type ValidationAction = 'soumis' | 'valide_manager' | 'valide_compta' | 'paye' | 'rejete' | 'retour_brouillon';

export type UserRole = 'commercial' | 'admin' | 'manager' | 'comptable';

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  siret: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  payment_terms_days: number | null;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Invoice {
  id: string;
  invoice_number: string | null;
  supplier_id: string | null;
  supplier_name: string | null;
  invoice_date: string | null;
  due_date: string | null;
  received_date: string | null;
  amount_ht: number | null;
  amount_tva: number | null;
  amount_ttc: number | null;
  tva_rate: number | null;
  currency: string;
  status: InvoiceStatus;
  file_path: string | null;
  file_name: string | null;
  original_file_name: string | null;
  file_size: number | null;
  extraction_data: ExtractionData | null;
  extraction_confidence: number | null;
  extraction_reviewed: boolean;
  notes: string | null;
  payment_reference: string | null;
  payment_date: string | null;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
  supplier?: Supplier;
  items?: InvoiceItem[];
  validations?: InvoiceValidation[];
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number | null;
  total_ht: number | null;
  tva_rate: number | null;
  product_code: string | null;
  sort_order: number;
  created_at: string;
}

export interface InvoiceValidation {
  id: string;
  invoice_id: string;
  action: ValidationAction;
  from_status: string;
  to_status: string;
  comment: string | null;
  validated_by: string;
  created_at: string;
  validator_profile?: Profile;
}

export interface ExtractionData {
  supplier_name?: string;
  invoice_number?: string;
  invoice_date?: string;
  due_date?: string;
  amount_ht?: number;
  amount_tva?: number;
  amount_ttc?: number;
  tva_rate?: number;
  line_items?: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    total_ht: number;
    product_code?: string;
  }>;
  confidence: number;
  raw_text?: string;
}

export interface InvoiceFilters {
  search?: string;
  status?: InvoiceStatus | 'all';
  supplier_id?: string;
  date_from?: string;
  date_to?: string;
  overdue_only?: boolean;
}

export interface InvoiceStats {
  total_pending: number;
  total_overdue: number;
  paid_this_month: number;
  total_ttc_pending: number;
  total_ttc_overdue: number;
  total_ttc_paid_month: number;
}

export const INVOICE_STATUS_CONFIG: Record<InvoiceStatus, { label: string; color: string; bgClass: string }> = {
  brouillon: { label: 'Brouillon', color: 'hsl(var(--status-brouillon))', bgClass: 'bg-status-brouillon/10 text-status-brouillon' },
  soumis: { label: 'Soumis', color: 'hsl(var(--status-soumis))', bgClass: 'bg-status-soumis/10 text-status-soumis' },
  valide_manager: { label: 'Validé Manager', color: 'hsl(var(--status-valide-manager))', bgClass: 'bg-status-valide-manager/10 text-status-valide-manager' },
  valide_compta: { label: 'Validé Compta', color: 'hsl(var(--status-valide-compta))', bgClass: 'bg-status-valide-compta/10 text-status-valide-compta' },
  paye: { label: 'Payé', color: 'hsl(var(--status-paye))', bgClass: 'bg-status-paye/10 text-status-paye' },
  rejete: { label: 'Rejeté', color: 'hsl(var(--status-rejete))', bgClass: 'bg-status-rejete/10 text-status-rejete' },
};
