// LocalStorage utility functions for RupeeRoot

const KEYS = {
  USER: 'rupeeroot_user',
  AUTH: 'rupeeroot_auth',
  TRANSACTIONS: 'rupeeroot_transactions',
  BUDGET: 'rupeeroot_budget',
  FAMILY: 'rupeeroot_family',
  WALLETS: 'rupeeroot_wallets',
  PREFERENCES: 'rupeeroot_preferences',
  GOALS: 'rupeeroot_goals',
  GOAL_CONTRIBUTIONS: 'rupeeroot_goal_contributions',
};

export function getItem(key) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
}

export function setItem(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('LocalStorage write failed:', e);
  }
}

export function removeItem(key) {
  localStorage.removeItem(key);
}

// Auth helpers
export function getUser() {
  return getItem(KEYS.USER);
}

export function setUser(user) {
  setItem(KEYS.USER, user);
  setItem(KEYS.AUTH, true);
}

export function isAuthenticated() {
  return getItem(KEYS.AUTH) === true;
}

export function logout() {
  removeItem(KEYS.USER);
  removeItem(KEYS.AUTH);
}

// Preferences helpers
export function getPreferences() {
  return (
    getItem(KEYS.PREFERENCES) || {
      currency: 'INR',
      language: 'en',
      theme: 'light',
    }
  );
}

export function setPreferences(prefs) {
  setItem(KEYS.PREFERENCES, prefs);
}

// Transaction helpers
export function getTransactions() {
  return getItem(KEYS.TRANSACTIONS) || [];
}

export function addTransaction(transaction) {
  const transactions = getTransactions();
  const newTransaction = {
    ...transaction,
    id: Date.now().toString(),
    createdAt: new Date().toISOString(),
  };
  transactions.unshift(newTransaction);
  setItem(KEYS.TRANSACTIONS, transactions);
  return newTransaction;
}

export function updateTransaction(id, updates) {
  const transactions = getTransactions().map((t) =>
    t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
  );
  setItem(KEYS.TRANSACTIONS, transactions);
  return transactions;
}

export function deleteTransaction(id) {
  const transactions = getTransactions().filter((t) => t.id !== id);
  setItem(KEYS.TRANSACTIONS, transactions);
}

// Budget helpers
const DEFAULT_BUDGET = {
  total: 45000,
  month: 'NOV',
  categoryLimits: {
    Groceries: 8000,
    Transport: 4000,
    Utilities: 5000,
    Entertainment: 3000,
    Shopping: 6000,
    Health: 4000,
  },
  customCategories: [],
};

export function getBudget() {
  const stored = getItem(KEYS.BUDGET);
  if (!stored) return DEFAULT_BUDGET;
  return {
    ...DEFAULT_BUDGET,
    ...stored,
    categoryLimits: {
      ...DEFAULT_BUDGET.categoryLimits,
      ...(stored.categoryLimits || {}),
    },
    customCategories: Array.isArray(stored.customCategories)
      ? stored.customCategories
      : [],
  };
}

export function setBudget(budget) {
  setItem(KEYS.BUDGET, budget);
}

// Family helpers
export function getFamily() {
  return (
    getItem(KEYS.FAMILY) || [
      { id: '1', name: 'You', role: 'Self', contribution: 25000 },
      { id: '2', name: 'Partner', role: 'Spouse', contribution: 20000 },
    ]
  );
}

export function setFamily(family) {
  setItem(KEYS.FAMILY, family);
}

// Wallet helpers
export function getWallets() {
  return (
    getItem(KEYS.WALLETS) || [
      { id: '1', name: 'UPI', type: 'digital', balance: 12500 },
      { id: '2', name: 'Cash', type: 'cash', balance: 8000 },
    ]
  );
}

export function setWallets(wallets) {
  setItem(KEYS.WALLETS, wallets);
}

// Savings Goals helpers
export function getGoals() {
  return getItem(KEYS.GOALS) || [];
}

export function setGoals(goals) {
  setItem(KEYS.GOALS, goals);
}

export function getGoalContributions() {
  return getItem(KEYS.GOAL_CONTRIBUTIONS) || [];
}

export function setGoalContributions(contributions) {
  setItem(KEYS.GOAL_CONTRIBUTIONS, contributions);
}

// Seed demo data
export function seedDemoData(force = false) {
  if (force || !getItem(KEYS.TRANSACTIONS) || getTransactions().length === 0) {
    const demoTransactions = [
      {
        id: '1',
        type: 'expense',
        amount: 4500,
        category: 'Groceries',
        method: 'UPI',
        date: '2026-11-20',
        description: 'Monthly grocery shopping',
        memberId: '1',
        isShared: true,
        createdAt: '2026-11-20T10:00:00Z',
      },
      {
        id: '2',
        type: 'expense',
        amount: 2000,
        category: 'Transport',
        method: 'UPI',
        date: '2026-11-18',
        description: 'Metro card recharge',
        memberId: '1',
        isShared: false,
        createdAt: '2026-11-18T09:00:00Z',
      },
      {
        id: '3',
        type: 'expense',
        amount: 3500,
        category: 'Utilities',
        method: 'UPI',
        date: '2026-11-15',
        description: 'Electricity bill',
        memberId: '2',
        isShared: true,
        createdAt: '2026-11-15T14:00:00Z',
      },
      {
        id: '4',
        type: 'expense',
        amount: 1500,
        category: 'Entertainment',
        method: 'Cash',
        date: '2026-11-12',
        description: 'Movie & dinner',
        memberId: '2',
        isShared: true,
        createdAt: '2026-11-12T19:00:00Z',
      },
      {
        id: '5',
        type: 'expense',
        amount: 5000,
        category: 'Shopping',
        method: 'UPI',
        date: '2026-11-10',
        description: 'Winter clothes',
        memberId: '1',
        isShared: false,
        createdAt: '2026-11-10T16:00:00Z',
      },
      {
        id: '6',
        type: 'expense',
        amount: 2000,
        category: 'Health',
        method: 'Cash',
        date: '2026-11-08',
        description: 'Pharmacy',
        memberId: '2',
        isShared: true,
        createdAt: '2026-11-08T11:00:00Z',
      },
      {
        id: '7',
        type: 'income',
        amount: 45000,
        category: 'Salary',
        method: 'UPI',
        date: '2026-11-01',
        description: 'Monthly salary',
        memberId: '1',
        isShared: true,
        createdAt: '2026-11-01T09:00:00Z',
      },
    ];
    setItem(KEYS.TRANSACTIONS, demoTransactions);
  }

  if (force || !getItem(KEYS.BUDGET)) {
    setBudget(DEFAULT_BUDGET);
  }

  if (force || !getItem(KEYS.FAMILY)) {
    setFamily([
      { id: '1', name: 'You', role: 'Self', contribution: 25000 },
      { id: '2', name: 'Partner', role: 'Spouse', contribution: 20000 },
    ]);
  }

  if (force || !getItem(KEYS.WALLETS)) {
    setWallets([
      { id: '1', name: 'UPI', type: 'digital', balance: 12500 },
      { id: '2', name: 'Cash', type: 'cash', balance: 8000 },
    ]);
  }

  if (force || !getItem(KEYS.PREFERENCES)) {
    setPreferences({ currency: 'INR', language: 'en', theme: 'light' });
  }

  if (force || !getItem(KEYS.GOALS)) {
    setGoals([
      {
        id: 'goal-1',
        title: 'Emergency Household Reserve',
        targetAmount: 50000,
        currentAmount: 18500,
        cadence: 'monthly',
        suggestedContribution: 5000,
        targetDate: '2027-05-31',
        isShared: true,
        challengeType: null,
        status: 'active',
        createdAt: '2026-11-01T09:00:00Z',
      },
      {
        id: 'goal-2',
        title: 'Daily ₹100 Chai & Spare Change',
        targetAmount: 3000,
        currentAmount: 1200,
        cadence: 'daily',
        suggestedContribution: 100,
        targetDate: '2026-12-31',
        isShared: false,
        challengeType: '30-Day Micro-Save',
        status: 'active',
        createdAt: '2026-11-05T09:00:00Z',
      },
    ]);
  }

  if (force || !getItem(KEYS.GOAL_CONTRIBUTIONS)) {
    setGoalContributions([
      {
        id: 'contrib-1',
        goalId: 'goal-1',
        memberId: '1',
        amount: 10000,
        source: 'manual',
        note: 'November salary transfer',
        contributedAt: '2026-11-02T10:00:00Z',
      },
      {
        id: 'contrib-2',
        goalId: 'goal-1',
        memberId: '2',
        amount: 8500,
        source: 'manual',
        note: 'Partner contribution',
        contributedAt: '2026-11-05T11:30:00Z',
      },
      {
        id: 'contrib-3',
        goalId: 'goal-2',
        memberId: '1',
        amount: 1200,
        source: 'challenge',
        note: '12 days completed',
        contributedAt: '2026-11-18T18:00:00Z',
      },
    ]);
  }
}

export { KEYS };
