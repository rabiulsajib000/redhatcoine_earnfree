-- 1. Add bit_balance to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bit_balance NUMERIC(12,4) NOT NULL DEFAULT 0;

-- 2. Deposits table
CREATE TABLE IF NOT EXISTS public.deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_usd NUMERIC(12,4) NOT NULL CHECK (amount_usd > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('bkash','nagad','rocket','usdt','bank','other')),
  payment_account TEXT NOT NULL,
  transaction_id TEXT,
  screenshot_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note TEXT,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own deposits" ON public.deposits FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'owner'));
CREATE POLICY "Users create own deposits" ON public.deposits FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Staff update deposits" ON public.deposits FOR UPDATE USING (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'owner'));

-- 3. Game rounds
CREATE TABLE IF NOT EXISTS public.game_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game TEXT NOT NULL CHECK (game IN ('aviator','chicken_road')),
  bet_amount NUMERIC(12,4) NOT NULL CHECK (bet_amount > 0),
  multiplier NUMERIC(8,2) NOT NULL DEFAULT 0,
  payout NUMERIC(12,4) NOT NULL DEFAULT 0,
  result TEXT NOT NULL CHECK (result IN ('win','loss','cashout')),
  cashed_out_at NUMERIC(8,2),
  crash_at NUMERIC(8,2),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.game_rounds ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_game_rounds_user ON public.game_rounds(user_id, created_at DESC);

CREATE POLICY "Users view own rounds" ON public.game_rounds FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'owner'));
CREATE POLICY "Users insert own rounds" ON public.game_rounds FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 4. Game settings (single row, id=1)
CREATE TABLE IF NOT EXISTS public.game_settings (
  id INT PRIMARY KEY DEFAULT 1,
  aviator_enabled BOOLEAN NOT NULL DEFAULT true,
  chicken_enabled BOOLEAN NOT NULL DEFAULT true,
  house_edge_pct NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  min_bet_usd NUMERIC(12,4) NOT NULL DEFAULT 0.10,
  max_bet_usd NUMERIC(12,4) NOT NULL DEFAULT 10.00,
  min_crash_multiplier NUMERIC(5,2) NOT NULL DEFAULT 1.00,
  max_crash_multiplier NUMERIC(8,2) NOT NULL DEFAULT 50.00,
  wins_before_forced_loss INT NOT NULL DEFAULT 5,
  forced_loss_count INT NOT NULL DEFAULT 3,
  manual_mode BOOLEAN NOT NULL DEFAULT false,
  manual_next_outcome TEXT CHECK (manual_next_outcome IN ('win','loss','random')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT only_one_row CHECK (id = 1)
);
INSERT INTO public.game_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
ALTER TABLE public.game_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads game settings" ON public.game_settings FOR SELECT USING (true);
CREATE POLICY "Owners update game settings" ON public.game_settings FOR UPDATE USING (public.has_role(auth.uid(),'owner') OR public.has_role(auth.uid(),'admin'));

-- 5. Storage bucket for deposit proofs
INSERT INTO storage.buckets (id, name, public) VALUES ('deposit-proofs','deposit-proofs',false) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users upload own deposit proofs" ON storage.objects FOR INSERT WITH CHECK (bucket_id='deposit-proofs' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users view own deposit proofs" ON storage.objects FOR SELECT USING (bucket_id='deposit-proofs' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'owner')));
