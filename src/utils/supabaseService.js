import { supabase } from '../lib/supabaseClient';
import { getItem, KEYS } from './storage';

function assertClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.'
    );
  }
}

export function mapDbTransaction(row) {
  return {
    id: row.id,
    householdId: row.household_id,
    walletId: row.wallet_id,
    memberId: row.member_id,
    createdBy: row.created_by,
    type: row.type,
    amount: Number(row.amount),
    category: row.category,
    method: row.payment_method,
    date: row.transaction_date,
    description: row.description || '',
    isShared: row.is_shared ?? true,
    importHash: row.import_hash,
    createdAt: row.created_at,
  };
}

export function mapDbMember(row) {
  return {
    id: row.id,
    householdId: row.household_id,
    userId: row.user_id,
    name: row.display_name,
    role: row.family_relation || row.role || 'Member',
    memberRole: row.role,
    contribution: Number(row.monthly_contribution || 0),
  };
}

export function mapDbWallet(row) {
  return {
    id: row.id,
    householdId: row.household_id,
    ownerId: row.owner_id,
    name: row.name,
    type: row.type === 'UPI' ? 'digital' : row.type === 'Cash' ? 'cash' : 'bank',
    rawType: row.type,
    institution: row.institution || '',
    balance: Number(row.balance || 0),
  };
}

export function mapDbGoal(row) {
  return {
    id: row.id,
    householdId: row.household_id,
    createdBy: row.created_by,
    title: row.title,
    targetAmount: Number(row.target_amount),
    currentAmount: Number(row.current_amount || 0),
    cadence: row.cadence || 'monthly',
    suggestedContribution: Number(row.suggested_contribution || 0),
    targetDate: row.target_date || '',
    isShared: row.is_shared ?? true,
    challengeType: row.challenge_type || null,
    status: row.status || 'active',
    createdAt: row.created_at,
  };
}

export function mapDbGoalContribution(row) {
  return {
    id: row.id,
    goalId: row.goal_id,
    householdId: row.household_id,
    memberId: row.member_id,
    createdBy: row.created_by,
    amount: Number(row.amount),
    source: row.source || 'manual',
    note: row.note || '',
    contributedAt: row.contributed_at,
  };
}

export async function fetchProfile(userId) {
  assertClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function upsertProfile(userId, updates) {
  assertClient();
  const { data, error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        ...updates,
      },
      { onConflict: 'id' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchUserHouseholds(userId) {
  assertClient();
  const { data, error } = await supabase
    .from('household_members')
    .select('household_id, role, households(id, name, currency, created_by, created_at)')
    .eq('user_id', userId);
  if (error) throw error;
  return (data || [])
    .filter((row) => row.households)
    .map((row) => ({
      ...row.households,
      myRole: row.role,
    }));
}

export async function createHouseholdForUser({
  name,
  currency = 'INR',
  userId,
  displayName,
}) {
  assertClient();
  const { data: household, error: hErr } = await supabase
    .from('households')
    .insert({
      name: name.trim(),
      currency,
      created_by: userId,
    })
    .select()
    .single();
  if (hErr) throw hErr;

  const { error: mErr } = await supabase.from('household_members').insert({
    household_id: household.id,
    user_id: userId,
    display_name: displayName || 'You',
    role: 'admin',
    family_relation: 'Self',
    monthly_contribution: 0,
  });
  if (mErr) throw mErr;

  // Seed starter wallets & current month budget
  const now = new Date();
  await supabase.from('wallets').insert([
    { household_id: household.id, owner_id: userId, name: 'UPI', type: 'UPI', balance: 0 },
    { household_id: household.id, owner_id: userId, name: 'Cash', type: 'Cash', balance: 0 },
  ]);

  await supabase.from('budgets').insert({
    household_id: household.id,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    total_limit: 45000,
    category_limits: {},
    created_by: userId,
  });

  return household;
}

export async function createHouseholdInvitation({
  householdId,
  invitedBy,
  role = 'member',
}) {
  assertClient();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const randomCode = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  const inviteCode = `RR-${randomCode}`;

  const { data, error } = await supabase
    .from('household_invitations')
    .insert({
      household_id: householdId,
      invited_by: invitedBy,
      invite_code: inviteCode,
      role,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchHouseholdInvitations(householdId) {
  assertClient();
  const { data, error } = await supabase
    .from('household_invitations')
    .select('*')
    .eq('household_id', householdId)
    .is('accepted_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function acceptInvitationCode(inviteCode) {
  assertClient();
  const { data, error } = await supabase.rpc('accept_household_invitation', {
    p_invite_code: inviteCode,
  });
  if (error) throw error;
  return data;
}

export async function fetchHouseholdBundle(householdId) {
  assertClient();
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const [membersRes, walletsRes, categoriesRes, txRes, budgetRes] =
    await Promise.all([
      supabase
        .from('household_members')
        .select('*')
        .eq('household_id', householdId)
        .order('created_at', { ascending: true }),
      supabase
        .from('wallets')
        .select('*')
        .eq('household_id', householdId)
        .order('created_at', { ascending: true }),
      supabase
        .from('categories')
        .select('*')
        .eq('household_id', householdId)
        .order('name', { ascending: true }),
      supabase
        .from('transactions')
        .select('*')
        .eq('household_id', householdId)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('budgets')
        .select('*')
        .eq('household_id', householdId)
        .eq('year', year)
        .eq('month', month)
        .maybeSingle(),
    ]);

  if (membersRes.error) throw membersRes.error;
  if (walletsRes.error) throw walletsRes.error;
  if (categoriesRes.error) throw categoriesRes.error;
  if (txRes.error) throw txRes.error;
  if (budgetRes.error) throw budgetRes.error;

  const monthShort = now
    .toLocaleString('en-US', { month: 'short' })
    .toUpperCase();

  const customCategories = (categoriesRes.data || [])
    .filter((c) => c.type === 'expense' && c.is_custom)
    .map((c) => c.name);

  return {
    members: (membersRes.data || []).map(mapDbMember),
    wallets: (walletsRes.data || []).map(mapDbWallet),
    categories: categoriesRes.data || [],
    transactions: (txRes.data || []).map(mapDbTransaction),
    budget: budgetRes.data
      ? {
          id: budgetRes.data.id,
          total: Number(budgetRes.data.total_limit),
          month: monthShort,
          year,
          monthNumber: month,
          categoryLimits: budgetRes.data.category_limits || {},
          customCategories,
        }
      : {
          total: 45000,
          month: monthShort,
          year,
          monthNumber: month,
          categoryLimits: {},
          customCategories,
        },
  };
}

export async function insertTransactionRow({ householdId, userId, tx }) {
  assertClient();
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      household_id: householdId,
      created_by: userId,
      member_id: tx.memberId || null,
      wallet_id: tx.walletId || null,
      type: tx.type,
      amount: tx.amount,
      category: tx.category,
      payment_method: tx.method || 'UPI',
      transaction_date: tx.date,
      description: tx.description || '',
      is_shared: tx.isShared ?? true,
      import_hash: tx.importHash || null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapDbTransaction(data);
}

export async function updateTransactionRow(id, updates) {
  assertClient();
  const payload = {};
  if (updates.type !== undefined) payload.type = updates.type;
  if (updates.amount !== undefined) payload.amount = updates.amount;
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.method !== undefined) payload.payment_method = updates.method;
  if (updates.date !== undefined) payload.transaction_date = updates.date;
  if (updates.description !== undefined) payload.description = updates.description;
  if (updates.memberId !== undefined) payload.member_id = updates.memberId || null;
  if (updates.isShared !== undefined) payload.is_shared = updates.isShared;

  const { data, error } = await supabase
    .from('transactions')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapDbTransaction(data);
}

export async function deleteTransactionRow(id) {
  assertClient();
  const { error } = await supabase.from('transactions').delete().eq('id', id);
  if (error) throw error;
}

export async function upsertMonthlyBudgetRow({
  householdId,
  year,
  month,
  totalLimit,
  categoryLimits,
  userId,
}) {
  assertClient();
  const { data, error } = await supabase
    .from('budgets')
    .upsert(
      {
        household_id: householdId,
        year,
        month,
        total_limit: totalLimit,
        category_limits: categoryLimits || {},
        created_by: userId,
      },
      { onConflict: 'household_id,year,month' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function insertCustomCategoryRow({
  householdId,
  name,
  monthlyLimit,
  userId,
}) {
  assertClient();
  const { error } = await supabase.from('categories').upsert(
    {
      household_id: householdId,
      name,
      type: 'expense',
      is_custom: true,
      monthly_limit: monthlyLimit ?? null,
      created_by: userId,
    },
    { onConflict: 'household_id,type,name' }
  );
  if (error) throw error;
}

export async function deleteCustomCategoryRow({ householdId, name }) {
  assertClient();
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('household_id', householdId)
    .eq('name', name)
    .eq('is_custom', true);
  if (error) throw error;
}

export async function insertMemberRow({ householdId, member }) {
  assertClient();
  const { data, error } = await supabase
    .from('household_members')
    .insert({
      household_id: householdId,
      display_name: member.name,
      role: 'member',
      family_relation: member.role || 'Member',
      monthly_contribution: Number(member.contribution || 0),
    })
    .select()
    .single();
  if (error) throw error;
  return mapDbMember(data);
}

export async function updateMemberRow(id, updates) {
  assertClient();
  const { data, error } = await supabase
    .from('household_members')
    .update({
      display_name: updates.name,
      family_relation: updates.role,
      monthly_contribution: Number(updates.contribution || 0),
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapDbMember(data);
}

export async function deleteMemberRow(id) {
  assertClient();
  const { error } = await supabase
    .from('household_members')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

export async function insertWalletRow({ householdId, userId, wallet }) {
  assertClient();
  const { data, error } = await supabase
    .from('wallets')
    .insert({
      household_id: householdId,
      owner_id: userId,
      name: wallet.name,
      type: wallet.rawType || (wallet.type === 'cash' ? 'Cash' : wallet.type === 'bank' ? 'Bank' : 'UPI'),
      institution: wallet.institution || null,
      balance: Number(wallet.balance || 0),
    })
    .select()
    .single();
  if (error) throw error;
  return mapDbWallet(data);
}

export async function updateWalletRow(id, updates) {
  assertClient();
  const payload = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.rawType !== undefined) payload.type = updates.rawType;
  if (updates.institution !== undefined) payload.institution = updates.institution || null;
  if (updates.balance !== undefined) payload.balance = Number(updates.balance || 0);

  const { data, error } = await supabase
    .from('wallets')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapDbWallet(data);
}

export async function deleteWalletRow(id) {
  assertClient();
  const { error } = await supabase.from('wallets').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchGoalsBundle(householdId) {
  assertClient();
  const [goalsRes, contribRes] = await Promise.all([
    supabase
      .from('savings_goals')
      .select('*')
      .eq('household_id', householdId)
      .order('created_at', { ascending: false }),
    supabase
      .from('goal_contributions')
      .select('*')
      .eq('household_id', householdId)
      .order('contributed_at', { ascending: false }),
  ]);

  if (goalsRes.error || contribRes.error) {
    // Gracefully return empty if migration 004 hasn't been executed yet
    return { goals: [], contributions: [] };
  }

  return {
    goals: (goalsRes.data || []).map(mapDbGoal),
    contributions: (contribRes.data || []).map(mapDbGoalContribution),
  };
}

export async function insertGoalRow({ householdId, userId, goal }) {
  assertClient();
  const { data, error } = await supabase
    .from('savings_goals')
    .insert({
      household_id: householdId,
      created_by: userId,
      title: goal.title,
      target_amount: Number(goal.targetAmount),
      current_amount: Number(goal.currentAmount || 0),
      cadence: goal.cadence || 'monthly',
      suggested_contribution: Number(goal.suggestedContribution || 0),
      target_date: goal.targetDate || null,
      is_shared: goal.isShared ?? true,
      challenge_type: goal.challengeType || null,
      status: goal.status || 'active',
    })
    .select()
    .single();
  if (error) throw error;
  return mapDbGoal(data);
}

export async function updateGoalRow(id, updates) {
  assertClient();
  const payload = {};
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.targetAmount !== undefined) payload.target_amount = Number(updates.targetAmount);
  if (updates.currentAmount !== undefined) payload.current_amount = Number(updates.currentAmount);
  if (updates.cadence !== undefined) payload.cadence = updates.cadence;
  if (updates.suggestedContribution !== undefined) {
    payload.suggested_contribution = Number(updates.suggestedContribution);
  }
  if (updates.targetDate !== undefined) payload.target_date = updates.targetDate || null;
  if (updates.isShared !== undefined) payload.is_shared = updates.isShared;
  if (updates.status !== undefined) payload.status = updates.status;

  const { data, error } = await supabase
    .from('savings_goals')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapDbGoal(data);
}

export async function deleteGoalRow(id) {
  assertClient();
  const { error } = await supabase.from('savings_goals').delete().eq('id', id);
  if (error) throw error;
}

export async function insertGoalContributionRow({
  householdId,
  userId,
  goalId,
  memberId,
  amount,
  source = 'manual',
  note = '',
}) {
  assertClient();
  const { data, error } = await supabase
    .from('goal_contributions')
    .insert({
      goal_id: goalId,
      household_id: householdId,
      member_id: memberId || null,
      created_by: userId,
      amount: Number(amount),
      source,
      note,
    })
    .select()
    .single();
  if (error) throw error;
  return mapDbGoalContribution(data);
}

export function hasPendingLocalStorageData() {
  const localTx = getItem(KEYS.TRANSACTIONS);
  const localBudget = getItem(KEYS.BUDGET);
  return Boolean(
    (Array.isArray(localTx) && localTx.length > 0) ||
      (localBudget && typeof localBudget === 'object')
  );
}

/**
 * Safely migrates browser LocalStorage records into the active Supabase household.
 * - Never deletes LocalStorage data automatically.
 * - Uses deterministic `import_hash` + `ignoreDuplicates: true` so repeated runs
 *   never duplicate transactions.
 */
export async function migrateLocalStorageToSupabase({
  householdId,
  userId,
  defaultMemberId,
}) {
  assertClient();

  const localTx = getItem(KEYS.TRANSACTIONS) || [];
  const localBudget = getItem(KEYS.BUDGET);
  const localWallets = getItem(KEYS.WALLETS) || [];

  let migratedTransactions = 0;

  if (Array.isArray(localTx) && localTx.length > 0) {
    const rows = localTx
      .filter((t) => Number(t.amount) > 0 && t.date)
      .map((t) => ({
        household_id: householdId,
        created_by: userId,
        member_id: defaultMemberId || null,
        type: t.type === 'income' ? 'income' : 'expense',
        amount: Number(t.amount),
        category: t.category || 'Other',
        payment_method:
          t.method === 'Cash' || t.method === 'Bank' ? t.method : 'UPI',
        transaction_date: t.date,
        description: t.description || '',
        is_shared: t.isShared ?? true,
        import_hash: `local_${t.id || `${t.date}_${t.amount}_${t.category}`}`,
      }));

    if (rows.length > 0) {
      const { data, error } = await supabase
        .from('transactions')
        .upsert(rows, {
          onConflict: 'household_id,import_hash',
          ignoreDuplicates: true,
        })
        .select('id');
      if (error) throw error;
      migratedTransactions = (data || []).length;
    }
  }

  if (localBudget && typeof localBudget === 'object') {
    const now = new Date();
    await upsertMonthlyBudgetRow({
      householdId,
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      totalLimit: Number(localBudget.total || 45000),
      categoryLimits: localBudget.categoryLimits || {},
      userId,
    });

    if (Array.isArray(localBudget.customCategories)) {
      for (const catName of localBudget.customCategories) {
        await insertCustomCategoryRow({
          householdId,
          name: catName,
          monthlyLimit: localBudget.categoryLimits?.[catName] ?? null,
          userId,
        });
      }
    }
  }

  if (Array.isArray(localWallets) && localWallets.length > 0) {
    const { data: existingWallets } = await supabase
      .from('wallets')
      .select('name')
      .eq('household_id', householdId);
    const existingNames = new Set(
      (existingWallets || []).map((w) => w.name.toLowerCase())
    );

    for (const w of localWallets) {
      if (!existingNames.has(String(w.name || '').toLowerCase())) {
        await insertWalletRow({ householdId, userId, wallet: w });
      } else if (Number(w.balance) > 0) {
        await supabase
          .from('wallets')
          .update({ balance: Number(w.balance) })
          .eq('household_id', householdId)
          .ilike('name', w.name);
      }
    }
  }

  return { migratedTransactions };
}
