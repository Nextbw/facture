-- ============================================
-- Migration: Invoice Management Module
-- ============================================

-- 1. Profiles table with roles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'commercial'
    CHECK (role IN ('commercial', 'admin', 'manager', 'comptable')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read all profiles" ON public.profiles
  FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), 'commercial');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Suppliers directory
CREATE TABLE public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  siret TEXT,
  address TEXT,
  city TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'France',
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  payment_terms_days INT DEFAULT 30,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all suppliers" ON public.suppliers
  FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert suppliers" ON public.suppliers
  FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Owner or privileged can update suppliers" ON public.suppliers
  FOR UPDATE USING (
    created_by = auth.uid()
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'comptable'))
  );

CREATE TRIGGER update_suppliers_updated_at
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. Invoices main table
CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT,
  supplier_id UUID REFERENCES public.suppliers(id),
  supplier_name TEXT,
  invoice_date DATE,
  due_date DATE,
  received_date DATE DEFAULT CURRENT_DATE,
  amount_ht NUMERIC(12,2),
  amount_tva NUMERIC(12,2),
  amount_ttc NUMERIC(12,2),
  tva_rate NUMERIC(5,2) DEFAULT 20.00,
  currency TEXT DEFAULT 'EUR',
  status TEXT NOT NULL DEFAULT 'brouillon'
    CHECK (status IN ('brouillon', 'soumis', 'valide_manager', 'valide_compta', 'paye', 'rejete')),
  file_path TEXT,
  file_name TEXT,
  original_file_name TEXT,
  file_size INT,
  extraction_data JSONB,
  extraction_confidence NUMERIC(3,2),
  extraction_reviewed BOOLEAN DEFAULT false,
  notes TEXT,
  payment_reference TEXT,
  payment_date DATE,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own or privileged see all" ON public.invoices
  FOR SELECT USING (
    uploaded_by = auth.uid()
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'comptable'))
  );
CREATE POLICY "Users insert own invoices" ON public.invoices
  FOR INSERT WITH CHECK (uploaded_by = auth.uid());
CREATE POLICY "Users update based on role" ON public.invoices
  FOR UPDATE USING (
    (uploaded_by = auth.uid() AND status = 'brouillon')
    OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'comptable'))
  );

CREATE INDEX idx_invoices_status ON public.invoices(status);
CREATE INDEX idx_invoices_due_date ON public.invoices(due_date);
CREATE INDEX idx_invoices_uploaded_by ON public.invoices(uploaded_by);
CREATE INDEX idx_invoices_supplier_id ON public.invoices(supplier_id);

CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. Invoice line items
CREATE TABLE public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity NUMERIC(10,3) DEFAULT 1,
  unit_price NUMERIC(12,2),
  total_ht NUMERIC(12,2),
  tva_rate NUMERIC(5,2) DEFAULT 20.00,
  product_code TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see items via invoice access" ON public.invoice_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.invoices
      WHERE invoices.id = invoice_items.invoice_id
      AND (invoices.uploaded_by = auth.uid()
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'comptable')))
    )
  );
CREATE POLICY "Users insert items for own invoices" ON public.invoice_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.invoices WHERE invoices.id = invoice_items.invoice_id AND invoices.uploaded_by = auth.uid())
  );
CREATE POLICY "Users update items based on role" ON public.invoice_items
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.invoices
      WHERE invoices.id = invoice_items.invoice_id
      AND ((invoices.uploaded_by = auth.uid() AND invoices.status = 'brouillon')
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'comptable')))
    )
  );
CREATE POLICY "Users delete items based on role" ON public.invoice_items
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.invoices
      WHERE invoices.id = invoice_items.invoice_id
      AND ((invoices.uploaded_by = auth.uid() AND invoices.status = 'brouillon')
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'comptable')))
    )
  );

-- 6. Validation audit trail
CREATE TABLE public.invoice_validations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('soumis', 'valide_manager', 'valide_compta', 'paye', 'rejete', 'retour_brouillon')),
  from_status TEXT NOT NULL,
  to_status TEXT NOT NULL,
  comment TEXT,
  validated_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.invoice_validations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see validations for accessible invoices" ON public.invoice_validations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.invoices
      WHERE invoices.id = invoice_validations.invoice_id
      AND (invoices.uploaded_by = auth.uid()
        OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'comptable')))
    )
  );
CREATE POLICY "Authorized users insert validations" ON public.invoice_validations
  FOR INSERT WITH CHECK (validated_by = auth.uid());

-- 7. Storage bucket for invoices
INSERT INTO storage.buckets (id, name, public) VALUES ('invoices', 'invoices', false);

CREATE POLICY "Users upload own invoices" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'invoices' AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Users read own or privileged read all" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'invoices'
    AND (auth.uid()::text = (storage.foldername(name))[1]
      OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'manager', 'comptable')))
  );
CREATE POLICY "Users delete own invoices" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'invoices' AND auth.uid()::text = (storage.foldername(name))[1]
  );
