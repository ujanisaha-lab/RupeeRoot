-- ============================================================================
-- Migration 004: Goal-Based Micro-Savings & Collaborative Family Goals
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.savings_goals (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id            uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  created_by              uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title                   text NOT NULL CHECK (char_length(trim(title)) > 0),
  target_amount           numeric(14, 2) NOT NULL CHECK (target_amount > 0),
  current_amount          numeric(14, 2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  cadence                 text NOT NULL DEFAULT 'monthly' CHECK (cadence IN ('daily', 'weekly', 'monthly', 'flexible')),
  suggested_contribution  numeric(12, 2) NOT NULL DEFAULT 0 CHECK (suggested_contribution >= 0),
  target_date             date,
  is_shared               boolean NOT NULL DEFAULT true,
  challenge_type          text,
  status                  text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_savings_goals_household
  ON public.savings_goals (household_id, status);

CREATE TRIGGER trg_savings_goals_updated_at
  BEFORE UPDATE ON public.savings_goals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.goal_contributions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id         uuid NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  household_id    uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  member_id       uuid REFERENCES public.household_members(id) ON DELETE SET NULL,
  created_by      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  amount          numeric(14, 2) NOT NULL CHECK (amount > 0),
  source          text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'round_up', 'challenge')),
  note            text DEFAULT '',
  contributed_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goal_contributions_goal
  ON public.goal_contributions (goal_id, contributed_at DESC);

-- RLS Policies
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_contributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "savings_goals_select_member"
  ON public.savings_goals FOR SELECT
  TO authenticated
  USING (public.is_household_member(household_id));

CREATE POLICY "savings_goals_insert_member"
  ON public.savings_goals FOR INSERT
  TO authenticated
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "savings_goals_update_member"
  ON public.savings_goals FOR UPDATE
  TO authenticated
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "savings_goals_delete_admin_or_creator"
  ON public.savings_goals FOR DELETE
  TO authenticated
  USING (
    public.is_household_admin(household_id)
    OR created_by = auth.uid()
  );

CREATE POLICY "goal_contributions_select_member"
  ON public.goal_contributions FOR SELECT
  TO authenticated
  USING (public.is_household_member(household_id));

CREATE POLICY "goal_contributions_insert_member"
  ON public.goal_contributions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_household_member(household_id)
    AND (created_by IS NULL OR created_by = auth.uid())
  );

CREATE POLICY "goal_contributions_delete_admin_or_creator"
  ON public.goal_contributions FOR DELETE
  TO authenticated
  USING (
    public.is_household_admin(household_id)
    OR created_by = auth.uid()
  );
