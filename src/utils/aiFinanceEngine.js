/**
 * Builds a privacy-safe, aggregated household financial snapshot and provides
 * deterministic, data-grounded answers & savings plans when offline or when
 * GEMINI_API_KEY is not configured on the server.
 */

export function buildFinancialContext({
  totalIncome,
  totalExpenses,
  budget,
  expensesByCategory,
  transactions,
  goals,
  wallets,
  family,
  health,
}) {
  const sortedCategories = Object.entries(expensesByCategory || {})
    .sort(([, a], [, b]) => b - a)
    .map(([category, amount]) => ({ category, amount }));

  const upiTotal = transactions
    .filter((t) => t.type === 'expense' && t.method === 'UPI')
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  const cashTotal = transactions
    .filter((t) => t.type === 'expense' && t.method === 'Cash')
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  return {
    totalIncome,
    totalExpenses,
    monthlyBudget: Number(budget?.total || 0),
    remainingBudget: Number(budget?.total || 0) - totalExpenses,
    topCategories: sortedCategories.slice(0, 5),
    categoryLimits: budget?.categoryLimits || {},
    upiTotal,
    cashTotal,
    walletTotal: wallets.reduce((s, w) => s + Number(w.balance || 0), 0),
    memberCount: family.length,
    healthScore: health?.totalScore ?? 0,
    healthGrade: health?.grade ?? 'B',
    goals: goals.map((g) => ({
      id: g.id,
      title: g.title,
      targetAmount: Number(g.targetAmount),
      currentAmount: Number(g.currentAmount || 0),
      cadence: g.cadence,
      status: g.status,
    })),
  };
}

export function generateAssistantReply({ question, ctx, formatMoney }) {
  const q = String(question || '').toLowerCase();
  const topCat = ctx.topCategories[0];
  const budgetPct =
    ctx.monthlyBudget > 0
      ? Math.round((ctx.totalExpenses / ctx.monthlyBudget) * 100)
      : 0;

  if (q.includes('health') || q.includes('score')) {
    return `Your current Financial Health Score is ${ctx.healthScore}/100 (Grade ${ctx.healthGrade}). You have spent ${formatMoney(ctx.totalExpenses)} of your ${formatMoney(ctx.monthlyBudget)} monthly budget (${budgetPct}%), with ${formatMoney(Math.max(ctx.totalIncome - ctx.totalExpenses, 0))} net cash-flow surplus.`;
  }

  if (q.includes('cut') || q.includes('reduce') || q.includes('save') || q.includes('recommend')) {
    if (!topCat) {
      return `You haven't recorded any expenses yet. Once you log spends, I'll pinpoint your highest categories and suggest realistic daily/weekly savings targets.`;
    }
    const trimAmt = Math.round(topCat.amount * 0.15);
    return `Your largest spending category is ${topCat.category} at ${formatMoney(topCat.amount)}. Trimming 15% from ${topCat.category} would free up ${formatMoney(trimAmt)} this month (${formatMoney(Math.round(trimAmt / 4))} per week) that you can route into your active savings goals.`;
  }

  if (q.includes('budget') || q.includes('limit') || q.includes('remaining')) {
    const overCaps = Object.entries(ctx.categoryLimits)
      .filter(([cat, lim]) => {
        const spent =
          ctx.topCategories.find((c) => c.category === cat)?.amount || 0;
        return Number(lim) > 0 && spent >= Number(lim) * 0.8;
      })
      .map(([cat]) => cat);

    const capNote =
      overCaps.length > 0
        ? ` Categories near or over their limit: ${overCaps.join(', ')}.`
        : ' All capped categories are currently within safe limits.';

    return `You have spent ${formatMoney(ctx.totalExpenses)} out of ${formatMoney(ctx.monthlyBudget)} (${budgetPct}% used), leaving ${formatMoney(ctx.remainingBudget)} remaining.${capNote}`;
  }

  if (q.includes('upi') || q.includes('cash') || q.includes('wallet')) {
    return `Your total wallet balance across accounts is ${formatMoney(ctx.walletTotal)}. In recorded expenses, you spent ${formatMoney(ctx.upiTotal)} via UPI and ${formatMoney(ctx.cashTotal)} via Cash.`;
  }

  // Default comprehensive spending analysis
  const breakdown = ctx.topCategories
    .slice(0, 3)
    .map((c) => `${c.category} (${formatMoney(c.amount)})`)
    .join(', ');

  return `This cycle, your household recorded ${formatMoney(ctx.totalIncome)} in income and ${formatMoney(ctx.totalExpenses)} in expenses (${budgetPct}% of your ${formatMoney(ctx.monthlyBudget)} budget).${
    breakdown ? ` Top categories: ${breakdown}.` : ''
  } Net cash flow is ${formatMoney(ctx.totalIncome - ctx.totalExpenses)}.`;
}

export function generateSavingsCoachPlan({ ctx }) {
  const monthlySurplus = Math.max(ctx.totalIncome - ctx.totalExpenses, 0);
  const safeMonthlyCapacity =
    monthlySurplus > 0
      ? Math.round(monthlySurplus * 0.35)
      : Math.max(Math.round(ctx.monthlyBudget * 0.1), 1500);

  const recommendedDaily = Math.max(Math.round(safeMonthlyCapacity / 30), 50);
  const recommendedWeekly = recommendedDaily * 7;

  const goalPlans = ctx.goals.map((g) => {
    const remaining = Math.max(g.targetAmount - g.currentAmount, 0);
    const goalDaily =
      g.cadence === 'daily'
        ? Math.min(recommendedDaily, Math.max(remaining, 50))
        : recommendedDaily;
    const goalWeekly = goalDaily * 7;
    const estDays = remaining > 0 ? Math.ceil(remaining / goalDaily) : 0;
    const estWeeks = estDays > 0 ? Math.ceil(estDays / 7) : 0;

    return {
      ...g,
      remaining,
      recommendedDaily: goalDaily,
      recommendedWeekly: goalWeekly,
      estDays,
      estWeeks,
    };
  });

  return {
    monthlySurplus,
    safeMonthlyCapacity,
    recommendedDaily,
    recommendedWeekly,
    goalPlans,
  };
}
