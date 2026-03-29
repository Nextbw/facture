import { z } from 'zod';

export const invoiceFormSchema = z.object({
  invoice_number: z.string().min(1, 'Numéro de facture requis'),
  supplier_name: z.string().min(1, 'Nom du fournisseur requis'),
  supplier_id: z.string().optional(),
  invoice_date: z.string().min(1, 'Date de facture requise'),
  due_date: z.string().min(1, "Date d'échéance requise"),
  amount_ht: z.coerce.number().min(0, 'Montant HT invalide'),
  amount_tva: z.coerce.number().min(0, 'Montant TVA invalide'),
  amount_ttc: z.coerce.number().min(0, 'Montant TTC invalide'),
  tva_rate: z.coerce.number().min(0).max(100).default(20),
  notes: z.string().optional(),
});

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;

export const invoiceItemSchema = z.object({
  description: z.string().min(1, 'Description requise'),
  quantity: z.coerce.number().min(0.001, 'Quantité invalide'),
  unit_price: z.coerce.number().min(0, 'Prix unitaire invalide'),
  total_ht: z.coerce.number().min(0),
  tva_rate: z.coerce.number().min(0).max(100).default(20),
  product_code: z.string().optional(),
});

export type InvoiceItemFormValues = z.infer<typeof invoiceItemSchema>;

export const validationFormSchema = z.object({
  comment: z.string().optional(),
});

export type ValidationFormValues = z.infer<typeof validationFormSchema>;

export const supplierFormSchema = z.object({
  name: z.string().min(1, 'Nom requis'),
  siret: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  postal_code: z.string().optional(),
  country: z.string().default('France'),
  contact_name: z.string().optional(),
  contact_email: z.string().email('Email invalide').optional().or(z.literal('')),
  contact_phone: z.string().optional(),
  payment_terms_days: z.coerce.number().min(0).default(30),
  notes: z.string().optional(),
});

export type SupplierFormValues = z.infer<typeof supplierFormSchema>;
