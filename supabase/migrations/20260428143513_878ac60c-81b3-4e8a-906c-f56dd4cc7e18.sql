-- 1. Profile additions
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS country TEXT,
  ADD COLUMN IF NOT EXISTS kyc_status TEXT NOT NULL DEFAULT 'none';

-- 2. Platform settings additions
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS allowed_countries TEXT[] NOT NULL DEFAULT ARRAY['US','GB','IN','BD']::TEXT[],
  ADD COLUMN IF NOT EXISTS geo_restriction_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS block_vpn BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS kyc_required_for_withdrawal BOOLEAN NOT NULL DEFAULT false;

-- 3. KYC submissions table
CREATE TABLE IF NOT EXISTS public.kyc_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  country TEXT NOT NULL,
  id_type TEXT NOT NULL,
  id_document_url TEXT NOT NULL,
  selfie_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID
);

ALTER TABLE public.kyc_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "kyc_select_own" ON public.kyc_submissions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_staff(auth.uid()));

CREATE POLICY "kyc_insert_own" ON public.kyc_submissions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "kyc_update_own_pending" ON public.kyc_submissions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "kyc_update_staff" ON public.kyc_submissions
  FOR UPDATE TO authenticated
  USING (public.is_staff(auth.uid()));

-- 4. KYC documents storage bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('kyc-documents', 'kyc-documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "kyc_storage_user_upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'kyc-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "kyc_storage_user_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'kyc-documents' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_staff(auth.uid())));

CREATE POLICY "kyc_storage_user_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'kyc-documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 5. Auto-promote owner email
CREATE OR REPLACE FUNCTION public.auto_promote_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF lower(NEW.email) = 'rabiulsjib007@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'owner')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS auto_promote_owner_trigger ON auth.users;
CREATE TRIGGER auto_promote_owner_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_promote_owner();

-- 6. If owner email already exists, promote now
DO $$
DECLARE
  owner_uid UUID;
BEGIN
  SELECT id INTO owner_uid FROM auth.users WHERE lower(email) = 'rabiulsjib007@gmail.com' LIMIT 1;
  IF owner_uid IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (owner_uid, 'owner')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;