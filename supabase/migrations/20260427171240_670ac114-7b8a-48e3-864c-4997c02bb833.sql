
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('user', 'admin', 'owner');
CREATE TYPE public.user_status AS ENUM ('active', 'limited', 'blocked');
CREATE TYPE public.withdrawal_status AS ENUM ('pending', 'approved', 'rejected', 'paid');
CREATE TYPE public.ad_slot_type AS ENUM ('header', 'footer', 'sidebar', 'popup', 'task', 'blog', 'spin');
CREATE TYPE public.ad_network AS ENUM ('adsterra', 'startio', 'adsense', 'admob', 'custom');

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  display_name TEXT,
  avatar_url TEXT,
  balance_usd NUMERIC(12,4) NOT NULL DEFAULT 0,
  preferred_currency TEXT NOT NULL DEFAULT 'USD',
  referral_code TEXT UNIQUE NOT NULL DEFAULT substr(md5(random()::text), 1, 8),
  referred_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  device_id TEXT,
  ip_address TEXT,
  status public.user_status NOT NULL DEFAULT 'active',
  total_earned NUMERIC(12,4) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ USER ROLES (separate, security) ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Security definer role check
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','owner'))
$$;

-- ============ TASKS ============
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  reward_usd NUMERIC(8,4) NOT NULL DEFAULT 0.01,
  duration_seconds INT NOT NULL DEFAULT 20,
  daily_limit INT NOT NULL DEFAULT 1,
  ad_slot_id UUID,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.task_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  reward_usd NUMERIC(8,4) NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_task_completions_user_date ON public.task_completions(user_id, completed_at DESC);

-- ============ AD SLOTS ============
CREATE TABLE public.ad_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  network public.ad_network NOT NULL DEFAULT 'custom',
  slot_type public.ad_slot_type NOT NULL,
  ad_code TEXT NOT NULL,
  priority INT NOT NULL DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  impressions INT NOT NULL DEFAULT 0,
  clicks INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ WITHDRAWALS ============
CREATE TABLE public.withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_usd NUMERIC(12,4) NOT NULL,
  method TEXT NOT NULL,
  account_number TEXT NOT NULL,
  status public.withdrawal_status NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

-- ============ PAYMENT METHODS ============
CREATE TABLE public.payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  min_amount_usd NUMERIC(8,2) NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ DAILY BONUS ============
CREATE TABLE public.daily_bonus_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_usd NUMERIC(8,4) NOT NULL,
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_daily_bonus_user_date ON public.daily_bonus_claims(user_id, claimed_at DESC);

-- ============ SPIN ============
CREATE TABLE public.spin_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reward_usd NUMERIC(8,4) NOT NULL,
  spun_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_spin_user_date ON public.spin_results(user_id, spun_at DESC);

-- ============ BLOG ============
CREATE TABLE public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  meta_description TEXT,
  cover_image_url TEXT,
  content TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  views INT NOT NULL DEFAULT 0,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ
);

-- ============ NOTIFICATIONS ============
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  type TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_broadcast BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notif_user ON public.notifications(user_id, created_at DESC);

-- ============ ACTIVITY LOGS ============
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  action TEXT NOT NULL,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ SETTINGS (single row) ============
CREATE TABLE public.platform_settings (
  id INT PRIMARY KEY DEFAULT 1,
  bdt_per_usd NUMERIC(10,4) NOT NULL DEFAULT 117.5,
  daily_task_limit INT NOT NULL DEFAULT 3,
  daily_spin_limit INT NOT NULL DEFAULT 3,
  daily_bonus_usd NUMERIC(8,4) NOT NULL DEFAULT 0.02,
  spin_min_usd NUMERIC(8,4) NOT NULL DEFAULT 0.005,
  spin_max_usd NUMERIC(8,4) NOT NULL DEFAULT 0.05,
  min_withdrawal_usd NUMERIC(8,2) NOT NULL DEFAULT 5,
  referral_bonus_usd NUMERIC(8,4) NOT NULL DEFAULT 0.10,
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  site_name TEXT NOT NULL DEFAULT 'EarnHub',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT single_row CHECK (id = 1)
);
INSERT INTO public.platform_settings (id) VALUES (1);

-- ============ AUTO PROFILE + ROLE ON SIGNUP ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ref_code TEXT;
  ref_user_id UUID;
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');

  ref_code := NEW.raw_user_meta_data->>'referral_code';
  IF ref_code IS NOT NULL THEN
    SELECT id INTO ref_user_id FROM public.profiles WHERE referral_code = ref_code LIMIT 1;
    IF ref_user_id IS NOT NULL THEN
      UPDATE public.profiles SET referred_by = ref_user_id WHERE id = NEW.id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ ENABLE RLS ============
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_bonus_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spin_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- ============ RLS POLICIES ============

-- profiles
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_select_staff" ON public.profiles FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_update_staff" ON public.profiles FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()));

-- user_roles
CREATE POLICY "roles_select_own" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "roles_select_staff" ON public.user_roles FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "roles_manage_owner" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'owner')) WITH CHECK (public.has_role(auth.uid(), 'owner'));

-- tasks: everyone reads active; staff manages
CREATE POLICY "tasks_select_all" ON public.tasks FOR SELECT TO authenticated USING (is_active OR public.is_staff(auth.uid()));
CREATE POLICY "tasks_manage_staff" ON public.tasks FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- task_completions
CREATE POLICY "completions_select_own" ON public.task_completions FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_staff(auth.uid()));
CREATE POLICY "completions_insert_own" ON public.task_completions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- ad_slots: public read active (so anonymous visitors see ads)
CREATE POLICY "ads_select_active" ON public.ad_slots FOR SELECT USING (is_active OR public.is_staff(auth.uid()));
CREATE POLICY "ads_manage_staff" ON public.ad_slots FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- withdrawals
CREATE POLICY "wd_select_own" ON public.withdrawals FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_staff(auth.uid()));
CREATE POLICY "wd_insert_own" ON public.withdrawals FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "wd_update_staff" ON public.withdrawals FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()));

-- payment_methods: public read active
CREATE POLICY "pm_select_active" ON public.payment_methods FOR SELECT USING (is_active OR public.is_staff(auth.uid()));
CREATE POLICY "pm_manage_staff" ON public.payment_methods FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- daily_bonus_claims
CREATE POLICY "bonus_select_own" ON public.daily_bonus_claims FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_staff(auth.uid()));
CREATE POLICY "bonus_insert_own" ON public.daily_bonus_claims FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- spin_results
CREATE POLICY "spin_select_own" ON public.spin_results FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_staff(auth.uid()));
CREATE POLICY "spin_insert_own" ON public.spin_results FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- blog_posts: public read published
CREATE POLICY "blog_select_published" ON public.blog_posts FOR SELECT USING (is_published OR public.is_staff(auth.uid()));
CREATE POLICY "blog_manage_staff" ON public.blog_posts FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- notifications
CREATE POLICY "notif_select_own" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id OR is_broadcast OR public.is_staff(auth.uid()));
CREATE POLICY "notif_update_own" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "notif_manage_staff" ON public.notifications FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- activity_logs
CREATE POLICY "logs_select_staff" ON public.activity_logs FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "logs_insert_any" ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (true);

-- platform_settings: public read, staff write
CREATE POLICY "settings_select_all" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "settings_update_staff" ON public.platform_settings FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()));

-- ============ SEED DATA ============
INSERT INTO public.payment_methods (name, code, min_amount_usd, instructions) VALUES
  ('bKash', 'bkash', 1, 'Send to merchant. Submit your bKash number.'),
  ('Nagad', 'nagad', 1, 'Send to merchant. Submit your Nagad number.'),
  ('PayPal', 'paypal', 5, 'Submit your PayPal email.'),
  ('Stripe (Card)', 'stripe', 10, 'Bank transfer via Stripe Connect.');

INSERT INTO public.tasks (title, description, reward_usd, duration_seconds, daily_limit) VALUES
  ('Watch Banner Ad', 'Watch a short banner advertisement', 0.01, 15, 3),
  ('Watch Video Ad', 'Watch a video ad to completion', 0.03, 30, 2),
  ('Visit Sponsor Page', 'Stay on sponsor page for 20 seconds', 0.02, 20, 2);

INSERT INTO public.blog_posts (slug, title, meta_description, content, is_published, published_at) VALUES
  ('welcome-to-earnhub', 'Welcome to EarnHub — Earn Money Online in 2026',
   'Discover how to earn real money online by completing simple tasks, watching ads, and inviting friends.',
   E'# Welcome to EarnHub\n\nEarnHub is a premium platform where you can earn money online by completing simple tasks. Whether you watch short ads, spin the wheel, or invite friends — every action puts real money into your wallet.\n\n## How it works\n\n1. Sign up for free\n2. Complete daily tasks\n3. Withdraw via bKash, Nagad, PayPal, or Stripe\n\nGet started today!',
   TRUE, now());
