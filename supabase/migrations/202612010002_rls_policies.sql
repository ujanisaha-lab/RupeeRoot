-- ============================================================================
-- Migration 002: RupeeRoot Row-Level Security (RLS) Policies
-- ============================================================================
-- Every exposed table enforces RLS. Access is strictly scoped to the
-- authenticated user's profile or verified household membership.
-- ============================================================================

-- Helper functions (SECURITY DEFINER to avoid recursive RLS lookups)
CREATE OR REPLACE FUNCTION public.is_household_member(target_household_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members hm
    WHERE hm.household_id = target_household_id
      AND hm.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_household_admin(target_household_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.household_members hm
    WHERE hm.household_id = target_household_id
      AND hm.user_id = auth.uid()
      AND hm.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_household_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_household_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_household_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_household_admin(uuid) TO authenticated;

-- Enable RLS on every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;

-- ---- 1. profiles ----
CREATE POLICY "profiles_select_self"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "profiles_insert_self"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_self"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_delete_self"
  ON public.profiles FOR DELETE
  TO authenticated
  USING (id = auth.uid());

-- ---- 2. households ----
CREATE POLICY "households_select_member_or_creator"
  ON public.households FOR SELECT
  TO authenticated
  USING (
    public.is_household_member(id)
    OR created_by = auth.uid()
  );

CREATE POLICY "households_insert_creator"
  ON public.households FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "households_update_admin"
  ON public.households FOR UPDATE
  TO authenticated
  USING (public.is_household_admin(id))
  WITH CHECK (public.is_household_admin(id));

CREATE POLICY "households_delete_admin"
  ON public.households FOR DELETE
  TO authenticated
  USING (public.is_household_admin(id));

-- ---- 3. household_members ----
CREATE POLICY "household_members_select_member"
  ON public.household_members FOR SELECT
  TO authenticated
  USING (public.is_household_member(household_id));

CREATE POLICY "household_members_insert_admin_or_bootstrap"
  ON public.household_members FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_household_admin(household_id)
    OR (
      user_id = auth.uid()
      AND role = 'admin'
      AND EXISTS (
        SELECT 1 FROM public.households h
        WHERE h.id = household_id AND h.created_by = auth.uid()
      )
    )
  );

CREATE POLICY "household_members_update_admin"
  ON public.household_members FOR UPDATE
  TO authenticated
  USING (public.is_household_admin(household_id))
  WITH CHECK (public.is_household_admin(household_id));

CREATE POLICY "household_members_delete_admin_or_self"
  ON public.household_members FOR DELETE
  TO authenticated
  USING (
    public.is_household_admin(household_id)
    OR user_id = auth.uid()
  );

-- ---- 4. household_invitations ----
CREATE POLICY "household_invitations_select_admin"
  ON public.household_invitations FOR SELECT
  TO authenticated
  USING (public.is_household_admin(household_id));

CREATE POLICY "household_invitations_insert_admin"
  ON public.household_invitations FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_household_admin(household_id)
    AND invited_by = auth.uid()
  );

CREATE POLICY "household_invitations_update_admin"
  ON public.household_invitations FOR UPDATE
  TO authenticated
  USING (public.is_household_admin(household_id))
  WITH CHECK (public.is_household_admin(household_id));

CREATE POLICY "household_invitations_delete_admin"
  ON public.household_invitations FOR DELETE
  TO authenticated
  USING (public.is_household_admin(household_id));

-- ---- 5. wallets ----
CREATE POLICY "wallets_select_member"
  ON public.wallets FOR SELECT
  TO authenticated
  USING (public.is_household_member(household_id));

CREATE POLICY "wallets_insert_member"
  ON public.wallets FOR INSERT
  TO authenticated
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "wallets_update_member"
  ON public.wallets FOR UPDATE
  TO authenticated
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "wallets_delete_admin_or_owner"
  ON public.wallets FOR DELETE
  TO authenticated
  USING (
    public.is_household_admin(household_id)
    OR owner_id = auth.uid()
  );

-- ---- 6. categories ----
CREATE POLICY "categories_select_member"
  ON public.categories FOR SELECT
  TO authenticated
  USING (public.is_household_member(household_id));

CREATE POLICY "categories_insert_member"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "categories_update_member"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "categories_delete_admin_or_creator"
  ON public.categories FOR DELETE
  TO authenticated
  USING (
    public.is_household_admin(household_id)
    OR created_by = auth.uid()
  );

-- ---- 7. transactions ----
CREATE POLICY "transactions_select_member"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (public.is_household_member(household_id));

CREATE POLICY "transactions_insert_member"
  ON public.transactions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_household_member(household_id)
    AND (created_by IS NULL OR created_by = auth.uid())
  );

CREATE POLICY "transactions_update_member"
  ON public.transactions FOR UPDATE
  TO authenticated
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "transactions_delete_member"
  ON public.transactions FOR DELETE
  TO authenticated
  USING (public.is_household_member(household_id));

-- ---- 8. budgets ----
CREATE POLICY "budgets_select_member"
  ON public.budgets FOR SELECT
  TO authenticated
  USING (public.is_household_member(household_id));

CREATE POLICY "budgets_insert_member"
  ON public.budgets FOR INSERT
  TO authenticated
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "budgets_update_member"
  ON public.budgets FOR UPDATE
  TO authenticated
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));

CREATE POLICY "budgets_delete_admin"
  ON public.budgets FOR DELETE
  TO authenticated
  USING (public.is_household_admin(household_id));
