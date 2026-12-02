/**
 * Deterministic, explainable Financial Health Score (0 - 100)
 * computed strictly from real household transactions, budgets, and goals.
 */
export function computeFinancialHealth({
  totalIncome = 0,
  totalExpenses = 0,
  budget = { total: 45000, categoryLimits: {} },
  expensesByCategory = {},
  goals = [],
  goalContributions = [],
}) {
  const budgetTotal = Math.max(Number(budget?.total) || 0, 1);
  const budgetUsageRatio = totalExpenses / budgetTotal;

  // 1. Budget Adherence (0 - 30 pts)
  let budgetScore = 30;
  let budgetReason = `Spent ${Math.round(budgetUsageRatio * 100)}% of your monthly budget.`;
  if (budgetUsageRatio > 1) {
    budgetScore = Math.max(0, Math.round(30 - (budgetUsageRatio - 1) * 60));
    budgetReason = `Exceeded monthly budget by ${Math.round((budgetUsageRatio - 1) * 100)}%.`;
  } else if (budgetUsageRatio > 0.85) {
    budgetScore = 22;
    budgetReason = `Used ${Math.round(budgetUsageRatio * 100)}% of budget — close to your monthly cap.`;
  }

  // 2. Cash Flow & Surplus (0 - 25 pts)
  let cashFlowScore = 12;
  let cashFlowReason = 'No income logged yet for this cycle.';
  if (totalIncome > 0) {
    const savingsRate = (totalIncome - totalExpenses) / totalIncome;
    if (savingsRate >= 0.3) {
      cashFlowScore = 25;
      cashFlowReason = `Strong ${Math.round(savingsRate * 100)}% net cash-flow surplus.`;
    } else if (savingsRate >= 0.15) {
      cashFlowScore = 20;
      cashFlowReason = `Healthy ${Math.round(savingsRate * 100)}% net cash-flow surplus.`;
    } else if (savingsRate >= 0) {
      cashFlowScore = 14;
      cashFlowReason = `Positive surplus (${Math.round(savingsRate * 100)}%), room to grow.`;
    } else {
      cashFlowScore = Math.max(0, Math.round(10 + savingsRate * 20));
      cashFlowReason = 'Expenses currently exceed recorded income.';
    }
  }

  // 3. Savings Consistency (0 - 25 pts)
  const totalGoalTarget = goals.reduce((s, g) => s + Number(g.targetAmount || 0), 0);
  const totalGoalSaved = goals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);
  const goalProgress = totalGoalTarget > 0 ? totalGoalSaved / totalGoalTarget : 0;
  const contribCount = goalContributions.length;

  let savingsScore = 5;
  let savingsReason = 'Create a savings goal to start building consistency.';
  if (goals.length > 0) {
    const progressPts = Math.min(15, Math.round(goalProgress * 20));
    const consistencyPts = Math.min(10, contribCount * 3);
    savingsScore = Math.min(25, progressPts + consistencyPts);
    savingsReason = `${goals.length} active/completed goal(s), ${contribCount} recorded deposit(s).`;
  }

  // 4. Category Guardrails (0 - 20 pts)
  const limits = Object.entries(budget?.categoryLimits || {}).filter(
    ([, lim]) => Number(lim) > 0
  );
  let guardrailScore = 16;
  let guardrailReason = 'Set category limits in Budgets for tighter tracking.';
  if (limits.length > 0) {
    const withinLimitCount = limits.filter(([cat, lim]) => {
      const spent = expensesByCategory[cat] || 0;
      return spent <= Number(lim);
    }).length;
    guardrailScore = Math.round((withinLimitCount / limits.length) * 20);
    guardrailReason = `${withinLimitCount} of ${limits.length} capped categories are within limit.`;
  }

  const totalScore = Math.min(
    100,
    Math.max(0, budgetScore + cashFlowScore + savingsScore + guardrailScore)
  );

  let statusLabel = 'Needs Attention';
  let grade = 'C';
  if (totalScore >= 85) {
    statusLabel = 'Excellent';
    grade = 'A+';
  } else if (totalScore >= 70) {
    statusLabel = 'Healthy';
    grade = 'A';
  } else if (totalScore >= 50) {
    statusLabel = 'Fair';
    grade = 'B';
  }

  const recommendations = [];
  if (budgetUsageRatio > 0.85) {
    recommendations.push('Trim discretionary spending to keep monthly budget usage under 85%.');
  }
  if (goals.length === 0 || contribCount < 2) {
    recommendations.push('Log regular daily or weekly micro-savings deposits in Goals.');
  }
  if (limits.length > 0 && guardrailScore < 20) {
    recommendations.push('Review categories exceeding their monthly cap in Budgets.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Your household finances are balanced — consider raising your emergency reserve target.');
  }

  return {
    totalScore,
    grade,
    statusLabel,
    pillars: [
      { key: 'budget', label: 'Budget Adherence', score: budgetScore, max: 30, reason: budgetReason },
      { key: 'cashflow', label: 'Cash Flow Surplus', score: cashFlowScore, max: 25, reason: cashFlowReason },
      { key: 'savings', label: 'Savings Consistency', score: savingsScore, max: 25, reason: savingsReason },
      { key: 'guardrails', label: 'Category Guardrails', score: guardrailScore, max: 20, reason: guardrailReason },
    ],
    recommendations,
  };
}
