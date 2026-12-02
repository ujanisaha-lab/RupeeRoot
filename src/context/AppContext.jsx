import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import {
  getUser,
  setUser as saveLocalUser,
  isAuthenticated as checkLocalAuth,
  logout as doLocalLogout,
  getTransactions,
  addTransaction as saveLocalTransaction,
  updateTransaction as editLocalTransaction,
  deleteTransaction as removeLocalTransaction,
  getBudget,
  setBudget as saveLocalBudget,
  getFamily,
  setFamily as saveLocalFamily,
  getWallets,
  setWallets as saveLocalWallets,
  getPreferences,
  setPreferences as saveLocalPreferences,
  seedDemoData,
} from '../utils/storage';
import {
  fetchProfile,
  upsertProfile,
  fetchUserHouseholds,
  createHouseholdForUser,
  createHouseholdInvitation,
  fetchHouseholdInvitations,
  acceptInvitationCode,
  fetchHouseholdBundle,
  insertTransactionRow,
  updateTransactionRow,
  deleteTransactionRow,
  upsertMonthlyBudgetRow,
  insertCustomCategoryRow,
  deleteCustomCategoryRow,
  insertMemberRow,
  updateMemberRow,
  deleteMemberRow,
  insertWalletRow,
  updateWalletRow,
  hasPendingLocalStorageData,
  migrateLocalStorageToSupabase,
} from '../utils/supabaseService';
import { EXPENSE_CATEGORIES, formatCurrency } from '../utils/helpers';

const AppContext = createContext(null);
const ACTIVE_HOUSEHOLD_KEY = 'rupeeroot_active_household_id';

export function AppProvider({ children }) {
  const [authUser, setAuthUser] = useState(null);
  const [user, setUser] = useState(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [dataLoading, setDataLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');

  const [households, setHouseholds] = useState([]);
  const [activeHousehold, setActiveHousehold] = useState(null);
  const [invitations, setInvitations] = useState([]);

  const [transactions, setTransactions] = useState([]);
  const [budget, setBudget] = useState(() => getBudget());
  const [family, setFamily] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [preferences, setPreferences] = useState(() => getPreferences());
  const [hasLocalDataToMigrate, setHasLocalDataToMigrate] = useState(false);

  const dismissError = useCallback(() => setGlobalError(''), []);

  const refreshLocalState = useCallback(() => {
    setTransactions(getTransactions());
    setBudget(getBudget());
    setFamily(getFamily());
    setWallets(getWallets());
    setPreferences(getPreferences());
  }, []);

  const loadCloudHouseholdData = useCallback(async (household) => {
    if (!household?.id) return;
    setDataLoading(true);
    try {
      const bundle = await fetchHouseholdBundle(household.id);
      setFamily(bundle.members);
      setWallets(bundle.wallets);
      setTransactions(bundle.transactions);
      setBudget(bundle.budget);

      if (household.myRole === 'admin') {
        const invs = await fetchHouseholdInvitations(household.id);
        setInvitations(invs);
      } else {
        setInvitations([]);
      }
      setHasLocalDataToMigrate(hasPendingLocalStorageData());
    } catch (err) {
      setGlobalError(err.message || 'Failed to load household data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  const loadUserCloudContext = useCallback(
    async (sessionUser) => {
      if (!sessionUser) return;
      setDataLoading(true);
      try {
        const profile = await fetchProfile(sessionUser.id);
        const resolvedName =
          profile?.full_name ||
          sessionUser.user_metadata?.full_name ||
          sessionUser.email?.split('@')[0] ||
          'User';
        setUser({
          id: sessionUser.id,
          name: resolvedName,
          email: profile?.email || sessionUser.email || '',
        });
        if (profile?.preferred_currency) {
          setPreferences({ currency: profile.preferred_currency });
        }

        const userHouseholds = await fetchUserHouseholds(sessionUser.id);
        setHouseholds(userHouseholds);

        if (userHouseholds.length > 0) {
          const savedId = localStorage.getItem(ACTIVE_HOUSEHOLD_KEY);
          const chosen =
            userHouseholds.find((h) => h.id === savedId) || userHouseholds[0];
          setActiveHousehold(chosen);
          localStorage.setItem(ACTIVE_HOUSEHOLD_KEY, chosen.id);
          await loadCloudHouseholdData(chosen);
        } else {
          setActiveHousehold(null);
          setFamily([]);
          setWallets([]);
          setTransactions([]);
        }
      } catch (err) {
        setGlobalError(err.message || 'Could not initialize cloud account.');
      } finally {
        setDataLoading(false);
      }
    },
    [loadCloudHouseholdData]
  );

  // Initialize Auth (Supabase or LocalStorage fallback)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      const auth = checkLocalAuth();
      if (auth) {
        setAuthenticated(true);
        setUser(getUser());
        seedDemoData();
      }
      refreshLocalState();
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session }, error }) => {
        if (!mounted) return;
        if (error) {
          setGlobalError('Your session expired. Please log in again.');
          setAuthenticated(false);
          setAuthUser(null);
          setAuthLoading(false);
          return;
        }
        if (session?.user) {
          setAuthUser(session.user);
          setAuthenticated(true);
          loadUserCloudContext(session.user).finally(() => {
            if (mounted) setAuthLoading(false);
          });
        } else {
          setAuthenticated(false);
          setAuthUser(null);
          setAuthLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        setAuthUser(null);
        setUser(null);
        setAuthenticated(false);
        setHouseholds([]);
        setActiveHousehold(null);
        setTransactions([]);
        setFamily([]);
        setWallets([]);
        setAuthLoading(false);
        return;
      }
      if (
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        setAuthUser(session.user);
        setAuthenticated(true);
        loadUserCloudContext(session.user).finally(() => {
          if (mounted) setAuthLoading(false);
        });
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserCloudContext, refreshLocalState]);

  const login = useCallback(
    async ({ email, password, name }) => {
      setGlobalError('');
      if (!isSupabaseConfigured || !supabase) {
        const userData = { email, name: name || email.split('@')[0] };
        saveLocalUser(userData);
        setUser(userData);
        setAuthenticated(true);
        seedDemoData();
        refreshLocalState();
        return { user: userData };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return data;
    },
    [refreshLocalState]
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      setGlobalError('');
      if (!isSupabaseConfigured || !supabase) {
        const userData = { name, email };
        saveLocalUser(userData);
        setUser(userData);
        setAuthenticated(true);
        seedDemoData();
        refreshLocalState();
        return { needsEmailVerification: false };
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });
      if (error) throw error;

      return {
        user: data.user,
        needsEmailVerification: !data.session,
      };
    },
    [refreshLocalState]
  );

  const sendPasswordReset = useCallback(async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Password recovery requires Supabase to be configured.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Password update requires Supabase to be configured.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }, []);

  const logout = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      doLocalLogout();
      setUser(null);
      setAuthenticated(false);
      return;
    }
    await supabase.auth.signOut();
  }, []);

  const createHousehold = useCallback(
    async (name) => {
      if (!isSupabaseConfigured || !authUser) return null;
      const created = await createHouseholdForUser({
        name,
        currency: preferences?.currency || 'INR',
        userId: authUser.id,
        displayName: user?.name || authUser.email?.split('@')[0] || 'You',
      });
      const updated = await fetchUserHouseholds(authUser.id);
      setHouseholds(updated);
      const chosen = updated.find((h) => h.id === created.id) || updated[0];
      setActiveHousehold(chosen);
      localStorage.setItem(ACTIVE_HOUSEHOLD_KEY, chosen.id);
      await loadCloudHouseholdData(chosen);
      return chosen;
    },
    [authUser, user?.name, preferences?.currency, loadCloudHouseholdData]
  );

  const joinHouseholdByCode = useCallback(
    async (inviteCode) => {
      if (!isSupabaseConfigured || !authUser) return null;
      const householdId = await acceptInvitationCode(inviteCode);
      const updated = await fetchUserHouseholds(authUser.id);
      setHouseholds(updated);
      const chosen = updated.find((h) => h.id === householdId) || updated[0];
      if (chosen) {
        setActiveHousehold(chosen);
        localStorage.setItem(ACTIVE_HOUSEHOLD_KEY, chosen.id);
        await loadCloudHouseholdData(chosen);
      }
      return chosen;
    },
    [authUser, loadCloudHouseholdData]
  );

  const switchHousehold = useCallback(
    async (householdId) => {
      const target = households.find((h) => h.id === householdId);
      if (!target) return;
      setActiveHousehold(target);
      localStorage.setItem(ACTIVE_HOUSEHOLD_KEY, target.id);
      await loadCloudHouseholdData(target);
    },
    [households, loadCloudHouseholdData]
  );

  const createInvite = useCallback(
    async (role = 'member') => {
      if (!isSupabaseConfigured || !activeHousehold || !authUser) return null;
      const inv = await createHouseholdInvitation({
        householdId: activeHousehold.id,
        invitedBy: authUser.id,
        role,
      });
      setInvitations((prev) => [inv, ...prev]);
      return inv;
    },
    [activeHousehold, authUser]
  );

  const updateUserProfile = useCallback(
    async (updates) => {
      if (!isSupabaseConfigured || !authUser) {
        setUser((prev) => {
          const next = { ...(prev || {}), ...updates };
          saveLocalUser(next);
          return next;
        });
        return;
      }

      await upsertProfile(authUser.id, {
        full_name: updates.name ?? user?.name ?? '',
        email: updates.email ?? user?.email ?? '',
      });
      setUser((prev) => ({ ...(prev || {}), ...updates }));
    },
    [authUser, user?.name, user?.email]
  );

  const updatePreferences = useCallback(
    async (updates) => {
      setPreferences((prev) => {
        const next = { ...prev, ...updates };
        saveLocalPreferences(next);
        return next;
      });
      if (isSupabaseConfigured && authUser && updates.currency) {
        await upsertProfile(authUser.id, {
          preferred_currency: updates.currency,
        });
      }
    },
    [authUser]
  );

  const addTransaction = useCallback(
    async (transaction) => {
      if (!isSupabaseConfigured || !activeHousehold || !authUser) {
        const newTx = saveLocalTransaction(transaction);
        setTransactions(getTransactions());
        return newTx;
      }
      const created = await insertTransactionRow({
        householdId: activeHousehold.id,
        userId: authUser.id,
        tx: transaction,
      });
      setTransactions((prev) => [created, ...prev]);
      return created;
    },
    [activeHousehold, authUser]
  );

  const updateTransactionById = useCallback(
    async (id, updates) => {
      if (!isSupabaseConfigured || !activeHousehold) {
        editLocalTransaction(id, updates);
        setTransactions(getTransactions());
        return;
      }
      const updated = await updateTransactionRow(id, updates);
      setTransactions((prev) => prev.map((t) => (t.id === id ? updated : t)));
    },
    [activeHousehold]
  );

  const deleteTransactionById = useCallback(
    async (id) => {
      if (!isSupabaseConfigured || !activeHousehold) {
        removeLocalTransaction(id);
        setTransactions(getTransactions());
        return;
      }
      await deleteTransactionRow(id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    },
    [activeHousehold]
  );

  const updateBudget = useCallback(
    async (newBudget) => {
      if (!isSupabaseConfigured || !activeHousehold || !authUser) {
        saveLocalBudget(newBudget);
        setBudget(newBudget);
        return;
      }

      const now = new Date();
      const prevCustom = budget.customCategories || [];
      const nextCustom = newBudget.customCategories || [];

      const addedCategories = nextCustom.filter((c) => !prevCustom.includes(c));
      const removedCategories = prevCustom.filter((c) => !nextCustom.includes(c));

      for (const name of addedCategories) {
        await insertCustomCategoryRow({
          householdId: activeHousehold.id,
          name,
          monthlyLimit: newBudget.categoryLimits?.[name] ?? null,
          userId: authUser.id,
        });
      }
      for (const name of removedCategories) {
        await deleteCustomCategoryRow({
          householdId: activeHousehold.id,
          name,
        });
      }

      await upsertMonthlyBudgetRow({
        householdId: activeHousehold.id,
        year: newBudget.year || now.getFullYear(),
        month: newBudget.monthNumber || now.getMonth() + 1,
        totalLimit: Number(newBudget.total || 0),
        categoryLimits: newBudget.categoryLimits || {},
        userId: authUser.id,
      });

      setBudget(newBudget);
    },
    [activeHousehold, authUser, budget.customCategories]
  );

  const addFamilyMember = useCallback(
    async (member) => {
      if (!isSupabaseConfigured || !activeHousehold) {
        const next = [
          ...family,
          { id: Date.now().toString(), ...member },
        ];
        saveLocalFamily(next);
        setFamily(next);
        return;
      }
      const created = await insertMemberRow({
        householdId: activeHousehold.id,
        member,
      });
      setFamily((prev) => [...prev, created]);
    },
    [activeHousehold, family]
  );

  const updateFamilyMember = useCallback(
    async (id, updates) => {
      if (!isSupabaseConfigured || !activeHousehold) {
        const next = family.map((m) => (m.id === id ? { ...m, ...updates } : m));
        saveLocalFamily(next);
        setFamily(next);
        return;
      }
      const updated = await updateMemberRow(id, updates);
      setFamily((prev) => prev.map((m) => (m.id === id ? updated : m)));
    },
    [activeHousehold, family]
  );

  const removeFamilyMember = useCallback(
    async (id) => {
      if (!isSupabaseConfigured || !activeHousehold) {
        const next = family.filter((m) => m.id !== id);
        saveLocalFamily(next);
        setFamily(next);
        return;
      }
      await deleteMemberRow(id);
      setFamily((prev) => prev.filter((m) => m.id !== id));
    },
    [activeHousehold, family]
  );

  const updateFamily = useCallback(
    (newFamily) => {
      saveLocalFamily(newFamily);
      setFamily(newFamily);
    },
    []
  );

  const addWallet = useCallback(
    async (wallet) => {
      if (!isSupabaseConfigured || !activeHousehold || !authUser) {
        const next = [
          ...wallets,
          { id: Date.now().toString(), ...wallet },
        ];
        saveLocalWallets(next);
        setWallets(next);
        return;
      }
      const created = await insertWalletRow({
        householdId: activeHousehold.id,
        userId: authUser.id,
        wallet,
      });
      setWallets((prev) => [...prev, created]);
    },
    [activeHousehold, authUser, wallets]
  );

  const updateWallet = useCallback(
    async (id, updates) => {
      if (!isSupabaseConfigured || !activeHousehold) {
        const next = wallets.map((w) => (w.id === id ? { ...w, ...updates } : w));
        saveLocalWallets(next);
        setWallets(next);
        return;
      }
      const updated = await updateWalletRow(id, updates);
      setWallets((prev) => prev.map((w) => (w.id === id ? updated : w)));
    },
    [activeHousehold, wallets]
  );

  const updateWallets = useCallback((newWallets) => {
    saveLocalWallets(newWallets);
    setWallets(newWallets);
  }, []);

  const migrateLocalData = useCallback(async () => {
    if (!isSupabaseConfigured || !activeHousehold || !authUser) {
      throw new Error('Join or create a household before migrating data.');
    }
    const defaultMemberId =
      family.find((m) => m.userId === authUser.id)?.id || family[0]?.id || null;

    const result = await migrateLocalStorageToSupabase({
      householdId: activeHousehold.id,
      userId: authUser.id,
      defaultMemberId,
    });
    await loadCloudHouseholdData(activeHousehold);
    return result;
  }, [activeHousehold, authUser, family, loadCloudHouseholdData]);

  const resetDemoData = useCallback(() => {
    seedDemoData(true);
    refreshLocalState();
  }, [refreshLocalState]);

  const importBackupData = useCallback(
    (backup) => {
      if (!backup || typeof backup !== 'object') {
        throw new Error('Invalid backup file format.');
      }
      if (Array.isArray(backup.transactions)) {
        localStorage.setItem(
          'rupeeroot_transactions',
          JSON.stringify(backup.transactions)
        );
      }
      if (backup.budget && typeof backup.budget === 'object') {
        saveLocalBudget(backup.budget);
      }
      if (Array.isArray(backup.family)) {
        saveLocalFamily(backup.family);
      }
      if (Array.isArray(backup.wallets)) {
        saveLocalWallets(backup.wallets);
      }
      if (backup.preferences && typeof backup.preferences === 'object') {
        saveLocalPreferences(backup.preferences);
      }
      refreshLocalState();
    },
    [refreshLocalState]
  );

  const formatMoney = useCallback(
    (amount) => formatCurrency(amount, preferences?.currency || 'INR'),
    [preferences?.currency]
  );

  const allExpenseCategories = useMemo(() => {
    const custom = budget.customCategories || [];
    return Array.from(new Set([...EXPENSE_CATEGORIES, ...custom]));
  }, [budget.customCategories]);

  const totalExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [transactions]
  );

  const totalIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [transactions]
  );

  const remainingBudget = (budget.total || 0) - totalExpenses;

  const expensesByCategory = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'expense')
        .reduce((acc, t) => {
          acc[t.category] = (acc[t.category] || 0) + Number(t.amount || 0);
          return acc;
        }, {}),
    [transactions]
  );

  const needsHouseholdSetup =
    isSupabaseConfigured &&
    authenticated &&
    !authLoading &&
    !dataLoading &&
    !activeHousehold;

  const value = {
    isCloudMode: isSupabaseConfigured,
    authUser,
    user,
    authenticated,
    authLoading,
    dataLoading,
    globalError,
    dismissError,
    needsHouseholdSetup,
    households,
    activeHousehold,
    invitations,
    createHousehold,
    joinHouseholdByCode,
    switchHousehold,
    createInvite,
    login,
    register,
    sendPasswordReset,
    updatePassword,
    logout,
    updateUserProfile,
    preferences,
    updatePreferences,
    formatMoney,
    transactions,
    addTransaction,
    updateTransactionById,
    deleteTransactionById,
    budget,
    updateBudget,
    allExpenseCategories,
    family,
    updateFamily,
    addFamilyMember,
    updateFamilyMember,
    removeFamilyMember,
    wallets,
    updateWallets,
    addWallet,
    updateWallet,
    hasLocalDataToMigrate,
    migrateLocalData,
    resetDemoData,
    importBackupData,
    totalExpenses,
    totalIncome,
    remainingBudget,
    expensesByCategory,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
