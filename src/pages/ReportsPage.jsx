import React, { useMemo } from 'react';
import {
  Activity,
  BarChart3,
  Download,
  PiggyBank,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeFinancialHealth } from '../utils/healthScore';
import { getCategoryColor } from '../utils/helpers';

export default function ReportsPage() {
  const {
    transactions,
    budget,
    totalIncome,
    totalExpenses,
    expensesByCategory,
    goals,
    goalContributions,
    totalSaved,
    formatMoney,
  } = useApp();

  const health = useMemo(
    () =>
      computeFinancialHealth({
        totalIncome,
        totalExpenses,
        budget,
        expensesByCategory,
        goals,
        goalContributions,
      }),
    [totalIncome, totalExpenses, budget, expensesByCategory, goals, goalContributions]
  );

  // Monthly income vs expense comparison from real transactions
  const monthlySeries = useMemo(() => {
    const map = {};
    for (const tx of transactions) {
      if (!tx.date) continue;
      const ym = tx.date.slice(0, 7);
      if (!map[ym]) map[ym] = { ym, income: 0, expense: 0 };
      if (tx.type === 'income') map[ym].income += Number(tx.amount || 0);
      else map[ym].expense += Number(tx.amount || 0);
    }
    const sorted = Object.values(map).sort((a, b) => a.ym.localeCompare(b.ym));
    const maxVal = Math.max(
      ...sorted.flatMap((m) => [m.income, m.expense]),
      1
    );
    return {
      rows: sorted.slice(-6).map((m) => {
        const [y, mo] = m.ym.split('-');
        const label = new Date(Number(y), Number(mo) - 1, 1)
          .toLocaleString('en-US', { month: 'short', year: '2-digit' });
        return { ...m, label };
      }),
      maxVal,
    };
  }, [transactions]);

  // Savings breakdown by source
  const savingsBySource = useMemo(() => {
    const counts = { manual: 0, round_up: 0, challenge: 0 };
    for (const c of goalContributions) {
      const src = counts[c.source] !== undefined ? c.source : 'manual';
      counts[src] += Number(c.amount || 0);
    }
    return counts;
  }, [goalContributions]);

  const categoryRows = useMemo(() => {
    const limits = budget?.categoryLimits || {};
    return Object.entries(expensesByCategory)
      .sort(([, a], [, b]) => b - a)
      .map(([category, spent], idx) => {
        const share =
          totalExpenses > 0 ? Math.round((spent / totalExpenses) * 100) : 0;
        const limit = Number(limits[category] || 0);
        return {
          category,
          spent,
          share,
          limit,
          color: getCategoryColor(category, idx),
        };
      });
  }, [expensesByCategory, totalExpenses, budget?.categoryLimits]);

  function handleExportReport() {
    const report = {
      generatedAt: new Date().toISOString(),
      financialHealth: health,
      totals: {
        income: totalIncome,
        expenses: totalExpenses,
        monthlyBudget: budget.total,
        totalSaved,
      },
      monthlySeries: monthlySeries.rows,
      categoryBreakdown: categoryRows,
      savingsBySource,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rupeeroot-report-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E6E0D4] shadow-sm overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 md:p-7 border-b border-[#E6E0D4] gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0F172A] tracking-tight">
              REPORTS &amp; FINANCIAL HEALTH
            </h1>
            <p className="text-xs text-[#475569] mt-1">
              Explainable financial health score, spending trends, and savings analytics
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FAF7F2] hover:bg-[#F3EFE6] border border-[#E6E0D4] text-[#0F172A] text-xs font-semibold rounded-xl transition-all"
          >
            <Download size={14} />
            Export Report
          </button>
        </div>

        {/* Explainable Financial Health Score */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] bg-[#FAF7F2]/50">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={17} className="text-[#0F766E]" />
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Explainable Financial Health Indicator
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Score Gauge Card */}
            <div className="lg:col-span-4 bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-6 flex flex-col items-center justify-center text-center">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="#EFEAE0"
                    strokeWidth="12"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="#0F766E"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={`${(health.totalScore / 100) * (2 * Math.PI * 50)} ${2 * Math.PI * 50}`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold text-[#0F172A]">
                    {health.totalScore}
                  </span>
                  <span className="text-[11px] font-bold text-[#0F766E]">
                    Grade {health.grade}
                  </span>
                </div>
              </div>
              <p className="text-sm font-bold text-[#0F172A] mt-3">
                {health.statusLabel}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Calculated transparently across 4 weighted household pillars
              </p>
            </div>

            {/* Pillar Breakdown */}
            <div className="lg:col-span-8 bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {health.pillars.map((p) => {
                  const pct = Math.round((p.score / p.max) * 100);
                  return (
                    <div
                      key={p.key}
                      className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6E0D4] space-y-2"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-[#0F172A]">
                          {p.label}
                        </span>
                        <span className="text-xs font-extrabold text-[#0F766E]">
                          {p.score} / {p.max}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#E6E0D4] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0F766E] rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[#64748B]">{p.reason}</p>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#E6E0D4] space-y-1.5">
                {health.recommendations.map((rec, idx) => (
                  <p
                    key={idx}
                    className="flex items-center gap-2 text-xs text-[#475569]"
                  >
                    <CheckCircle2 size={13} className="text-[#0F766E] shrink-0" />
                    {rec}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Income vs Expense Trends + Savings Report */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 size={17} className="text-[#0F766E]" />
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Monthly Income vs. Expenses
                </h3>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#64748B]">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E]" />
                  Income
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0F172A]" />
                  Expense
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {monthlySeries.rows.map((m) => (
                <div key={m.ym} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-[#0F172A]">{m.label}</span>
                    <span className="text-[#475569]">
                      +{formatMoney(m.income)} / -{formatMoney(m.expense)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full h-2 bg-[#E6E0D4] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0F766E] rounded-full"
                        style={{
                          width: `${Math.round((m.income / monthlySeries.maxVal) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="w-full h-2 bg-[#E6E0D4] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0F172A] rounded-full"
                        style={{
                          width: `${Math.round((m.expense / monthlySeries.maxVal) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
              {monthlySeries.rows.length === 0 && (
                <p className="text-xs text-[#64748B] text-center py-8">
                  Add transactions to generate monthly trend comparisons.
                </p>
              )}
            </div>
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <PiggyBank size={17} className="text-[#0F766E]" />
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                Savings &amp; Goal Progress Report
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-[#FFFFFF] rounded-xl border border-[#E6E0D4] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                  Manual
                </p>
                <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                  {formatMoney(savingsBySource.manual)}
                </p>
              </div>
              <div className="bg-[#FFFFFF] rounded-xl border border-[#E6E0D4] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                  Round-Ups
                </p>
                <p className="text-sm font-bold text-[#0F766E] mt-0.5">
                  {formatMoney(savingsBySource.round_up)}
                </p>
              </div>
              <div className="bg-[#FFFFFF] rounded-xl border border-[#E6E0D4] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                  Challenges
                </p>
                <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                  {formatMoney(savingsBySource.challenge)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {goals.map((g) => {
                const pct = Math.min(
                  Math.round(
                    (Number(g.currentAmount || 0) /
                      Math.max(Number(g.targetAmount), 1)) *
                      100
                  ),
                  100
                );
                return (
                  <div
                    key={g.id}
                    className="bg-[#FFFFFF] rounded-xl border border-[#E6E0D4] p-3"
                  >
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-semibold text-[#0F172A]">
                        {g.title}
                      </span>
                      <span className="font-bold text-[#0F766E]">{pct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#E6E0D4] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0F766E] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {goals.length === 0 && (
                <p className="text-xs text-[#64748B] text-center py-6">
                  No savings goals created yet.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Category-Wise Breakdown Table */}
        <div className="p-5 md:p-7">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={17} className="text-[#0F766E]" />
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Category-Wise Breakdown
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E0D4] text-[11px] uppercase tracking-wider text-[#64748B]">
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 px-4">Spent</th>
                  <th className="py-2.5 px-4">Share</th>
                  <th className="py-2.5 pl-4">Monthly Cap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E0D4] text-sm">
                {categoryRows.map((row) => (
                  <tr key={row.category}>
                    <td className="py-3 pr-4 font-semibold text-[#0F172A] flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      {row.category}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#0F172A]">
                      {formatMoney(row.spent)}
                    </td>
                    <td className="py-3 px-4 text-[#475569]">{row.share}%</td>
                    <td className="py-3 pl-4 text-[#475569]">
                      {row.limit > 0 ? formatMoney(row.limit) : '—'}
                    </td>
                  </tr>
                ))}
                {categoryRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-xs text-[#64748B]"
                    >
                      No expense categories recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
