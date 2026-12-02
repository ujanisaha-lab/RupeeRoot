import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Wallet,
  CreditCard,
  TrendingDown,
  Users,
  Banknote,
  Smartphone,
  Landmark,
  PieChart,
  BarChart3,
  Lightbulb,
  AlertTriangle,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { computeFinancialHealth } from '../utils/healthScore';
import {
  formatDate,
  getCategoryColor,
  getCurrentMonth,
} from '../utils/helpers';
import QuickAddModal from '../components/QuickAddModal';
import WalletModal from '../components/WalletModal';

function CategoryDoughnutChart({ data, total, formatMoney }) {
  const [hovered, setHovered] = useState(null);
  const entries = Object.entries(data).sort(([, a], [, b]) => b - a);

  const radius = 56;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  const segments = entries.reduce((acc, [category, amount], idx) => {
    const fraction = total > 0 ? amount / total : 0;
    const dashLength = fraction * circumference;
    const prevOffset =
      acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
    acc.push({
      category,
      amount,
      percent: Math.round(fraction * 100),
      dashArray: `${Math.max(dashLength - 2, 0)} ${circumference}`,
      dashOffset: -prevOffset,
      nextOffset: prevOffset + dashLength,
      color: getCategoryColor(category, idx),
    });
    return acc;
  }, []);

  const activeSegment =
    segments.find((s) => s.category === hovered) || null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
        <svg
          viewBox="0 0 150 150"
          className="w-full h-full -rotate-90"
          role="img"
          aria-label="Category spending doughnut chart"
        >
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#EFEAE0"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.category}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={hovered === seg.category ? strokeWidth + 3 : strokeWidth}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              className="transition-all duration-300 cursor-pointer"
              onMouseEnter={() => setHovered(seg.category)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            {activeSegment ? activeSegment.category : 'Total Spent'}
          </span>
          <span className="text-sm font-extrabold text-[#0F172A] mt-0.5">
            {formatMoney(activeSegment ? activeSegment.amount : total)}
          </span>
          {activeSegment && (
            <span className="text-[10px] font-semibold text-[#0F766E]">
              {activeSegment.percent}%
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.slice(0, 5).map((seg) => (
          <div
            key={seg.category}
            onMouseEnter={() => setHovered(seg.category)}
            onMouseLeave={() => setHovered(null)}
            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors cursor-default ${
              hovered === seg.category ? 'bg-[#FAF7F2]' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-xs font-medium text-[#334155] truncate">
                {seg.category}
              </span>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs text-[#64748B]">{seg.percent}%</span>
              <span className="text-xs font-bold text-[#0F172A]">
                {formatMoney(seg.amount)}
              </span>
            </div>
          </div>
        ))}
        {segments.length === 0 && (
          <p className="text-xs text-[#64748B] text-center py-4">
            Add an expense to view the breakdown.
          </p>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const {
    budget,
    totalExpenses,
    totalIncome,
    remainingBudget,
    transactions,
    expensesByCategory,
    wallets,
    family,
    goals,
    goalContributions,
    formatMoney,
    t,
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

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  const safeBudgetTotal = Math.max(Number(budget.total) || 0, 1);
  const spentPercent = Math.min((totalExpenses / safeBudgetTotal) * 100, 100);
  const isOverBudget = totalExpenses > budget.total;

  // Monthly spending comparison derived strictly from recorded transactions
  const monthlyComparison = useMemo(() => {
    const grouped = transactions
      .filter((t) => t.type === 'expense' && t.date)
      .reduce((acc, t) => {
        const ym = t.date.slice(0, 7);
        acc[ym] = (acc[ym] || 0) + Number(t.amount || 0);
        return acc;
      }, {});

    const keys = Object.keys(grouped).sort();
    const currentMonthKey = keys[keys.length - 1];
    const currentSpend = currentMonthKey ? grouped[currentMonthKey] : totalExpenses;

    const series =
      keys.length > 0
        ? keys.slice(-4).map((ym) => {
            const [y, m] = ym.split('-');
            const label = new Date(Number(y), Number(m) - 1, 1)
              .toLocaleString('en-US', { month: 'short' })
              .toUpperCase();
            return { label, amount: grouped[ym], isCurrent: ym === currentMonthKey };
          })
        : [
            {
              label: budget.month || getCurrentMonth(),
              amount: 0,
              isCurrent: true,
            },
          ];

    const maxVal = Math.max(...series.map((s) => s.amount), budget.total, 1);
    const prevAmount = series.length >= 2 ? series[series.length - 2].amount : null;
    const deltaPct =
      prevAmount && prevAmount > 0
        ? Math.round(((currentSpend - prevAmount) / prevAmount) * 100)
        : null;

    return { series, maxVal, deltaPct };
  }, [transactions, totalExpenses, budget.total, budget.month]);

  const insights = useMemo(() => {
    const items = [];
    const sortedCats = Object.entries(expensesByCategory).sort(
      ([, a], [, b]) => b - a
    );
    if (sortedCats.length > 0) {
      const [topCat, topAmt] = sortedCats[0];
      const share = totalExpenses > 0 ? Math.round((topAmt / totalExpenses) * 100) : 0;
      items.push({
        label: 'Top Spending Category',
        value: `${topCat} (${share}%)`,
        detail: `${formatMoney(topAmt)} spent this cycle`,
      });
    }

    const upiSpent = transactions
      .filter((t) => t.type === 'expense' && t.method === 'UPI')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const upiPct = totalExpenses > 0 ? Math.round((upiSpent / totalExpenses) * 100) : 0;
    items.push({
      label: 'Payment Mix',
      value: `${upiPct}% UPI · ${100 - upiPct}% Cash`,
      detail: `${formatMoney(upiSpent)} via digital UPI`,
    });

    const netSavings = totalIncome - totalExpenses;
    items.push({
      label: 'Net Cash Flow',
      value: formatMoney(netSavings),
      detail:
        netSavings >= 0
          ? 'Income covers current household expenses'
          : 'Expenses exceed recorded income',
    });

    const limits = budget.categoryLimits || {};
    const warningCats = Object.entries(limits).filter(([cat, lim]) => {
      const spent = expensesByCategory[cat] || 0;
      return lim > 0 && spent / lim >= 0.8;
    });

    return { items, warningCats };
  }, [expensesByCategory, totalExpenses, totalIncome, transactions, budget.categoryLimits, formatMoney]);

  const memberNameById = useMemo(
    () =>
      family.reduce((acc, m) => {
        acc[m.id] = m.name;
        return acc;
      }, {}),
    [family]
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E6E0D4] shadow-sm overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 md:p-7 border-b border-[#E6E0D4]">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0F172A] tracking-tight">
              {t('dashboard.title')} ({budget.month || getCurrentMonth()})
            </h1>
            <p className="text-[#475569] text-sm mt-1">
              {t('dashboard.subtitle')}
            </p>
          </div>
          <button
            onClick={() => setQuickAddOpen(true)}
            className="mt-3 sm:mt-0 flex items-center gap-2 px-5 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-sm font-semibold rounded-xl transition-all shadow-sm"
          >
            <Plus size={16} />
            {t('dashboard.quickAdd')}
          </button>
        </div>

        {/* Prominent Monthly Budget Summary */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] space-y-5 bg-[#FAF7F2]/50">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-4 shadow-xs">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                {t('dashboard.totalBudget')}
              </p>
              <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
                {formatMoney(budget.total)}
              </p>
            </div>
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-4 shadow-xs">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                {t('dashboard.currentSpent')}
              </p>
              <p className="text-2xl font-extrabold text-[#0F172A] mt-1">
                {formatMoney(totalExpenses)}
              </p>
            </div>
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-4 shadow-xs">
              <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                {remainingBudget >= 0 ? t('dashboard.remainingBudget') : t('dashboard.overBudgetBy')}
              </p>
              <p
                className={`text-2xl font-extrabold mt-1 ${
                  remainingBudget >= 0 ? 'text-[#0F766E]' : 'text-[#DC2626]'
                }`}
              >
                {formatMoney(Math.abs(remainingBudget))}
              </p>
            </div>
          </div>

          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2.5 gap-1">
              <p className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
                CURRENT SPENT{' '}
                <span className="text-[#0F172A] font-bold">
                  {formatMoney(totalExpenses)}
                </span>{' '}
                of{' '}
                <span className="text-[#0F172A] font-bold">
                  {formatMoney(budget.total)}
                </span>
              </p>
              <span
                className={`text-xs font-semibold ${
                  isOverBudget ? 'text-[#DC2626]' : 'text-[#0F766E]'
                }`}
              >
                {Math.round((totalExpenses / safeBudgetTotal) * 100)}% used
                {isOverBudget ? ' · Limit exceeded' : ''}
              </span>
            </div>

            <div className="w-full h-3 bg-[#E6E0D4] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${spentPercent}%`,
                  background: isOverBudget
                    ? '#DC2626'
                    : 'linear-gradient(90deg, #0F766E, #059669)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Three Core Cards */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            {/* Card 1 - Wallets and Accounts */}
            <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 hover:border-[#0F766E]/35 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Wallet size={17} className="text-[#0F766E]" />
                    <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                      wallets and accounts
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWalletModalOpen(true)}
                    className="text-[11px] font-semibold text-[#0F766E] hover:underline transition-colors"
                  >
                    Manage
                  </button>
                </div>

                <div className="space-y-2.5">
                  {wallets.map((wallet) => (
                    <div
                      key={wallet.id}
                      className="flex items-center justify-between py-2.5 px-3 bg-[#FFFFFF] rounded-xl border border-[#E6E0D4]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] flex items-center justify-center">
                          {wallet.type === 'bank' ? (
                            <Landmark size={14} className="text-[#0F766E]" />
                          ) : wallet.type === 'digital' ? (
                            <Smartphone size={14} className="text-[#0F766E]" />
                          ) : (
                            <Banknote size={14} className="text-[#0F766E]" />
                          )}
                        </div>
                        <span className="text-sm text-[#0F172A] font-semibold">
                          {wallet.name}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-[#475569]">
                        {formatMoney(wallet.balance)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E6E0D4] flex justify-between text-sm">
                <span className="text-[#475569] font-medium">Total Balance</span>
                <span className="text-[#0F172A] font-bold">
                  {formatMoney(wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0))}
                </span>
              </div>
            </div>

            {/* Card 2 - Expense Overview */}
            <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 hover:border-[#0F766E]/35 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <TrendingDown size={17} className="text-[#0F766E]" />
                  <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                    Expense Overview
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {Object.entries(expensesByCategory)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 4)
                    .map(([category, amount], idx) => {
                      const percent =
                        totalExpenses > 0
                          ? Math.round((amount / totalExpenses) * 100)
                          : 0;
                      return (
                        <div key={category}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-[#475569] font-medium">{category}</span>
                            <span className="text-[#0F172A] font-semibold">
                              {formatMoney(amount)}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-[#E6E0D4] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${percent}%`,
                                backgroundColor: getCategoryColor(category, idx),
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>

                {Object.keys(expensesByCategory).length === 0 && (
                  <p className="text-sm text-[#64748B] text-center py-6">
                    No expenses yet
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#E6E0D4] flex justify-between text-sm">
                <span className="text-[#475569] font-medium">Total expenses</span>
                <span className="text-[#0F172A] font-bold">
                  {formatMoney(totalExpenses)}
                </span>
              </div>
            </div>

            {/* Card 3 - Family Finances */}
            <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 hover:border-[#0F766E]/35 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Users size={17} className="text-[#0F766E]" />
                    <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                      Family Finances
                    </h3>
                  </div>
                  <Link
                    to="/family"
                    className="text-[11px] font-semibold text-[#0F766E] hover:underline transition-colors"
                  >
                    Manage
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {family.slice(0, 3).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between py-2.5 px-3 bg-[#FFFFFF] rounded-xl border border-[#E6E0D4]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#ECFDF5] flex items-center justify-center">
                          <span className="text-xs text-[#0F766E] font-bold">
                            {member.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm text-[#0F172A] font-semibold">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {member.role}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-[#475569]">
                        {formatMoney(member.contribution)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E6E0D4] flex justify-between text-sm">
                <span className="text-[#475569] font-medium">Total contributions</span>
                <span className="text-[#0F172A] font-bold">
                  {formatMoney(
                    family.reduce(
                      (sum, m) => sum + Number(m.contribution || 0),
                      0
                    )
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics Row */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <PieChart size={17} className="text-[#0F766E]" />
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Category Breakdown
                </h3>
              </div>
              <Link
                to="/budgets"
                className="text-[11px] font-semibold text-[#0F766E] hover:underline transition-colors"
              >
                Edit limits
              </Link>
            </div>
            <CategoryDoughnutChart
              data={expensesByCategory}
              total={totalExpenses}
              formatMoney={formatMoney}
            />
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl border border-[#E6E0D4] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 size={17} className="text-[#0F766E]" />
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Monthly Spending Comparison
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-[#475569]">
                {monthlyComparison.deltaPct === null
                  ? 'Current cycle'
                  : monthlyComparison.deltaPct > 0
                  ? `+${monthlyComparison.deltaPct}% vs prev`
                  : `${monthlyComparison.deltaPct}% vs prev`}
              </span>
            </div>

            <div
              className="grid gap-3 items-end h-40 pt-4"
              style={{
                gridTemplateColumns: `repeat(${monthlyComparison.series.length}, minmax(0, 1fr))`,
              }}
            >
              {monthlyComparison.series.map((item) => {
                const heightPct = Math.max(
                  Math.round((item.amount / monthlyComparison.maxVal) * 100),
                  8
                );
                return (
                  <div
                    key={item.label}
                    className="flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="text-[10px] font-semibold text-[#475569]">
                      {formatMoney(item.amount)}
                    </span>
                    <div className="w-full max-w-[48px] flex-1 flex items-end bg-[#FFFFFF] rounded-xl p-1 border border-[#E6E0D4]">
                      <div
                        className="w-full rounded-lg transition-all duration-500"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: item.isCurrent ? '#0F766E' : '#94A3B8',
                        }}
                      />
                    </div>
                    <span
                      className={`text-[11px] tracking-wider ${
                        item.isCurrent
                          ? 'text-[#0F172A] font-bold'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Financial Insights */}
        <div className="p-5 md:p-7 border-b border-[#E6E0D4]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Lightbulb size={17} className="text-[#0F766E]" />
              <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                Financial Insights
              </h3>
            </div>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#0F766E]/20 text-[11px] font-bold text-[#0F766E] hover:bg-[#D1FAE5] transition-colors"
            >
              <Activity size={12} />
              Health Score: {health.totalScore}/100 ({health.grade})
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {insights.items.map((item) => (
              <div
                key={item.label}
                className="bg-[#FAF7F2] rounded-xl border border-[#E6E0D4] p-4"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {item.label}
                </p>
                <p className="text-base font-bold text-[#0F172A] mt-1">
                  {item.value}
                </p>
                <p className="text-xs text-[#475569] mt-1">{item.detail}</p>
              </div>
            ))}
          </div>

          {insights.warningCats.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-2 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 py-3">
              <AlertTriangle size={15} className="text-[#D97706] shrink-0" />
              <span className="text-xs font-medium text-[#92400E]">
                Approaching category limits:{' '}
                {insights.warningCats
                  .map(
                    ([cat, lim]) =>
                      `${cat} (${Math.round(((expensesByCategory[cat] || 0) / lim) * 100)}%)`
                  )
                  .join(', ')}
              </span>
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="p-5 md:p-7">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Recent Transactions
            </h3>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline transition-colors"
            >
              View all
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-2">
            {transactions.slice(0, 5).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-3 px-4 bg-[#FAF7F2] rounded-xl border border-[#E6E0D4] hover:border-[#0F766E]/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      tx.type === 'income' ? 'bg-[#ECFDF5]' : 'bg-[#FFFFFF] border border-[#E6E0D4]'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <CreditCard size={14} className="text-[#0F766E]" />
                    ) : (
                      <TrendingDown size={14} className="text-[#475569]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">
                      {tx.description || tx.category}
                    </p>
                    <p className="text-xs text-[#64748B] truncate">
                      {tx.category} · {tx.method} · {formatDate(tx.date)}
                      {tx.memberId && memberNameById[tx.memberId]
                        ? ` · ${memberNameById[tx.memberId]}`
                        : ''}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-bold shrink-0 ml-3 ${
                    tx.type === 'income' ? 'text-[#0F766E]' : 'text-[#0F172A]'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatMoney(tx.amount)}
                </span>
              </div>
            ))}

            {transactions.length === 0 && (
              <p className="text-sm text-[#64748B] text-center py-8">
                No transactions yet. Click &quot;+ QUICK ADD&quot; to get started.
              </p>
            )}
          </div>
        </div>
      </div>

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
      />
    </div>
  );
}
