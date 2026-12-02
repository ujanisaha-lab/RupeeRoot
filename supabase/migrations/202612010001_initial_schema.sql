-- ============================================================================
-- Migration 001: RupeeRoot Relational Household Finance Schema
-- ============================================================================
-- Tables:
--   1. profiles
--   2. households
--   3. household_members
--   4. household_invitations
--   5. wallets
--   6. categories
--   7. transactions
--   8. budgets
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES (1:1 with auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name           text NOT NULL DEFAULT '',
  email               text NOT NULL DEFAULT '',
  preferred_currency  text NOT NULL DEFAULT 'INR' CHECK (preferred_currency IN ('INR', 'USD', 'EUR', 'GBP')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile row on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. HOUSEHOLDS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.households (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL CHECK (char_length(trim(name)) > 0),
  currency    text NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD', 'EUR', 'GBP')),
  created_by  uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_households_updated_at
  BEFORE UPDATE ON public.households
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. HOUSEHOLD MEMBERS
-- Supports both linked auth users (user_id NOT NULL) and household-tracked
-- dependents/members added by an admin before they join (user_id NULL).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.household_members (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id          uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  user_id               uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  display_name          text NOT NULL CHECK (char_length(trim(display_name)) > 0),
  role                  text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  family_relation       text NOT NULL DEFAULT 'Member',
  monthly_contribution  numeric(12, 2) NOT NULL DEFAULT 0 CHECK (monthly_contribution >= 0),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  UNIQUE (household_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_household_members_user
  ON public.household_members (user_id);

CREATE INDEX IF NOT EXISTS idx_household_members_household
  ON public.household_members (household_id);

CREATE TRIGGER trg_household_members_updated_at
  BEFORE UPDATE ON public.household_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. HOUSEHOLD INVITATIONS (Secure code-based invite flow)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.household_invitations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id  uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  invited_by    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invite_code   text NOT NULL UNIQUE,
  role          text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  expires_at    timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_by   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_household_invitations_code
  ON public.household_invitations (invite_code);

-- ----------------------------------------------------------------------------
-- 5. WALLETS (UPI, Cash, Bank)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallets (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id  uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  owner_id      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name          text NOT NULL CHECK (char_length(trim(name)) > 0),
  type          text NOT NULL CHECK (type IN ('UPI', 'Cash', 'Bank')),
  institution   text,
  balance       numeric(14, 2) NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallets_household
  ON public.wallets (household_id);

CREATE TRIGGER trg_wallets_updated_at
  BEFORE UPDATE ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. CATEGORIES (Default + Custom per household)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id   uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  name           text NOT NULL CHECK (char_length(trim(name)) > 0),
  type           text NOT NULL DEFAULT 'expense' CHECK (type IN ('expense', 'income')),
  is_custom      boolean NOT NULL DEFAULT true,
  monthly_limit  numeric(14, 2) CHECK (monthly_limit IS NULL OR monthly_limit >= 0),
  created_by     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (household_id, type, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_household
  ON public.categories (household_id);

-- ----------------------------------------------------------------------------
-- 7. TRANSACTIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.transactions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id      uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  wallet_id         uuid REFERENCES public.wallets(id) ON DELETE SET NULL,
  member_id         uuid REFERENCES public.household_members(id) ON DELETE SET NULL,
  created_by        uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  type              text NOT NULL CHECK (type IN ('expense', 'income')),
  amount            numeric(14, 2) NOT NULL CHECK (amount > 0),
  category          text NOT NULL CHECK (char_length(trim(category)) > 0),
  payment_method    text NOT NULL DEFAULT 'UPI' CHECK (payment_method IN ('UPI', 'Cash', 'Bank')),
  transaction_date  date NOT NULL,
  description       text DEFAULT '',
  is_shared         boolean NOT NULL DEFAULT true,
  -- Deterministic key for idempotent localStorage / CSV migration
  import_hash       text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (household_id, import_hash)
);

CREATE INDEX IF NOT EXISTS idx_transactions_household_date
  ON public.transactions (household_id, transaction_date DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_household_category
  ON public.transactions (household_id, category);

CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. BUDGETS (Monthly total + category-specific limits)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.budgets (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id     uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  year             int NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  month            int NOT NULL CHECK (month BETWEEN 1 AND 12),
  total_limit      numeric(14, 2) NOT NULL DEFAULT 45000 CHECK (total_limit >= 0),
  category_limits  jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by       uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (household_id, year, month)
);

CREATE INDEX IF NOT EXISTS idx_budgets_household_period
  ON public.budgets (household_id, year DESC, month DESC);

CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- SECURE INVITATION ACCEPTANCE RPC
-- Allows an authenticated user to join a household via invite_code without
-- granting broad SELECT/INSERT access on household_invitations/members.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_household_invitation(p_invite_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_inv     public.household_invitations%ROWTYPE;
  v_name    text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_inv
  FROM public.household_invitations
  WHERE invite_code = upper(trim(p_invite_code))
    AND accepted_at IS NULL
    AND expires_at > now()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired invitation code';
  END IF;

  SELECT COALESCE(NULLIF(trim(full_name), ''), NULLIF(split_part(email, '@', 1), ''), 'Member')
  INTO v_name
  FROM public.profiles
  WHERE id = v_user_id;

  INSERT INTO public.household_members (
    household_id,
    user_id,
    display_name,
    role,
    family_relation,
    monthly_contribution
  )
  VALUES (
    v_inv.household_id,
    v_user_id,
    COALESCE(v_name, 'Member'),
    v_inv.role,
    'Member',
    0
  )
  ON CONFLICT (household_id, user_id) DO NOTHING;

  UPDATE public.household_invitations
  SET accepted_by = v_user_id,
      accepted_at = now()
  WHERE id = v_inv.id;

  RETURN v_inv.household_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_household_invitation(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_household_invitation(text) TO authenticated;
