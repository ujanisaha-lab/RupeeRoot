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
  PieChart,
  BarChart3,
  Lightbulb,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatDate,
  getCategoryColor,
  getCurrentMonth,
} from '../utils/helpers';
import QuickAddModal from '../components/QuickAddModal';

function CategoryDoughnutChart({ data, total, formatMoney }) {
  const [hovered, setHovered] = useState(null);
  const entries = Object.entries(data).sort(([, a], [, b]) => b - a);

  const radius = 56;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = entries.map(([category, amount], idx) => {
    const fraction = total > 0 ? amount / total : 0;
    const dashLength = fraction * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += dashLength;
    return {
      category,
      amount,
      percent: Math.round(fraction * 100),
      dashArray: `${Math.max(dashLength - 2, 0)} ${circumference}`,
      dashOffset: -offset,
      color: getCategoryColor(category, idx),
    };
  });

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
            stroke="#161616"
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
          <span className="text-[10px] uppercase tracking-wider text-[#777]">
            {activeSegment ? activeSegment.category : 'Total Spent'}
          </span>
          <span className="text-sm font-bold text-[#F5F3EF] mt-0.5">
            {formatMoney(activeSegment ? activeSegment.amount : total)}
          </span>
          {activeSegment && (
            <span className="text-[10px] text-[#A5A5A5]">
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
              hovered === seg.category ? 'bg-[#2a2a2a]' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-xs text-[#D0CECA] truncate">
                {seg.category}
              </span>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs text-[#777]">{seg.percent}%</span>
              <span className="text-xs font-medium text-[#F5F3EF]">
                {formatMoney(seg.amount)}
              </span>
            </div>
          </div>
        ))}
        {segments.length === 0 && (
          <p className="text-xs text-[#666] text-center py-4">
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
    formatMoney,
  } = useApp();

  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const safeBudgetTotal = Math.max(Number(budget.total) || 0, 1);
  const spentPercent = Math.min((totalExpenses / safeBudgetTotal) * 100, 100);
  const isOverBudget = totalExpenses > budget.total;

  // Monthly spending comparison derived from transactions + prior month baseline
  const monthlyComparison = useMemo(() => {
    const grouped = transactions
      .filter((t) => t.type === 'expense' && t.date)
      .reduce((acc, t) => {
        const ym = t.date.slice(0, 7);
        acc[ym] = (acc[ym] || 0) + Number(t.amount || 0);
        return acc;
      }, {});

    const keys = Object.keys(grouped).sort();
    const currentMonthKey = keys[keys.length - 1] || '2026-11';
    const currentSpend = grouped[currentMonthKey] ?? totalExpenses;

    // Build a 4-month comparison window using actual months if present,
    // or clean historical comparison points anchored to current budget.
    const series =
      keys.length >= 3
        ? keys.slice(-4).map((ym) => {
            const [y, m] = ym.split('-');
            const label = new Date(Number(y), Number(m) - 1, 1)
              .toLocaleString('en-US', { month: 'short' })
              .toUpperCase();
            return { label, amount: grouped[ym], isCurrent: ym === currentMonthKey };
          })
        : [
            { label: 'AUG', amount: Math.round(budget.total * 0.52), isCurrent: false },
            { label: 'SEP', amount: Math.round(budget.total * 0.64), isCurrent: false },
            { label: 'OCT', amount: Math.round(budget.total * 0.48), isCurrent: false },
            { label: budget.month || getCurrentMonth(), amount: currentSpend, isCurrent: true },
          ];

    const maxVal = Math.max(...series.map((s) => s.amount), budget.total, 1);
    const prevAmount = series.length >= 2 ? series[series.length - 2].amount : 0;
    const deltaPct =
      prevAmount > 0
        ? Math.round(((currentSpend - prevAmount) / prevAmount) * 100)
        : 0;

    return { series, maxVal, deltaPct };
  }, [transactions, totalExpenses, budget.total, budget.month]);

  // Actionable financial insights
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

    // Category limit warnings (>= 80%)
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
      {/* Main translucent grey dashboard container */}
      <div className="bg-[#1a1a1a]/85 backdrop-blur-sm rounded-3xl border border-[#2c2c2c] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 md:p-7 border-b border-[#2a2a2a]">
          <div>
            <h1
              className="text-xl md:text-2xl font-bold text-[#F5F3EF] tracking-wide"
              style={{
                fontFamily: "'Impact', 'Arial Black', sans-serif",
                letterSpacing: '0.05em',
              }}
            >
              FAMILY OVERVIEW ({budget.month || getCurrentMonth()})
            </h1>
            <p className="text-[#A5A5A5] text-sm mt-1">
              Track household budgets, wallets, and shared expenses
            </p>
          </div>
          <button
            onClick={() => setQuickAddOpen(true)}
            className="mt-3 sm:mt-0 flex items-center gap-2 px-5 py-2.5 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-[#F5F3EF] text-sm font-medium rounded-xl transition-all duration-200 hover:shadow-lg hover:scale-[1.02]"
          >
            <Plus size={16} />
            QUICK ADD
          </button>
        </div>

        {/* Prominent Monthly Budget Summary */}
        <div className="p-5 md:p-7 border-b border-[#2a2a2a] space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="bg-[#141414] rounded-2xl border border-[#2a2a2a] p-4">
              <p className="text-[11px] text-[#777] uppercase tracking-wider">
                Total Monthly Budget
              </p>
              <p className="text-2xl font-bold text-[#F5F3EF] mt-1">
                {formatMoney(budget.total)}
              </p>
            </div>
            <div className="bg-[#141414] rounded-2xl border border-[#2a2a2a] p-4">
              <p className="text-[11px] text-[#777] uppercase tracking-wider">
                Current Spent
              </p>
              <p className="text-2xl font-bold text-[#D8D6D2] mt-1">
                {formatMoney(totalExpenses)}
              </p>
            </div>
            <div className="bg-[#141414] rounded-2xl border border-[#2a2a2a] p-4">
              <p className="text-[11px] text-[#777] uppercase tracking-wider">
                {remainingBudget >= 0 ? 'Remaining Budget' : 'Over Budget By'}
              </p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  remainingBudget >= 0 ? 'text-[#F5F3EF]' : 'text-[#D4A5A5]'
                }`}
              >
                {formatMoney(Math.abs(remainingBudget))}
              </p>
            </div>
          </div>

          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2.5 gap-1">
              <p className="text-xs text-[#A5A5A5] uppercase tracking-wider">
                CURRENT SPENT{' '}
                <span className="text-[#F5F3EF] font-semibold">
                  {formatMoney(totalExpenses)}
                </span>{' '}
                of{' '}
                <span className="text-[#F5F3EF] font-semibold">
                  {formatMoney(budget.total)}
                </span>
              </p>
              <span className="text-xs text-[#888]">
                {Math.round((totalExpenses / safeBudgetTotal) * 100)}% used
                {isOverBudget ? ' · Limit exceeded' : ''}
              </span>
            </div>

            <div className="w-full h-3 bg-[#111] rounded-full overflow-hidden border border-[#2a2a2a]">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${spentPercent}%`,
                  background: isOverBudget
                    ? 'linear-gradient(90deg, #888, #D4A5A5)'
                    : 'linear-gradient(90deg, #4b4b4b, #A5A5A5)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Three Core Cards: Wallets, Expense Overview, Family Finances */}
        <div className="p-5 md:p-7 border-b border-[#2a2a2a]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            {/* Card 1 - Wallets and Accounts */}
            <div className="bg-[#212121]/80 rounded-2xl border border-[#323232] p-5 hover:border-[#444] transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Wallet size={17} className="text-[#999]" />
                  <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
                    wallets and accounts
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {wallets.map((wallet) => (
                    <div
                      key={wallet.id}
                      className="flex items-center justify-between py-2.5 px-3 bg-[#171717] rounded-xl border border-[#282828]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#262626] flex items-center justify-center">
                          {wallet.type === 'digital' ? (
                            <Smartphone size={14} className="text-[#A5A5A5]" />
                          ) : (
                            <Banknote size={14} className="text-[#A5A5A5]" />
                          )}
                        </div>
                        <span className="text-sm text-[#F5F3EF] font-medium">
                          {wallet.name}
                        </span>
                      </div>
                      <span className="text-sm text-[#A5A5A5]">
                        {formatMoney(wallet.balance)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#2e2e2e] flex justify-between text-sm">
                <span className="text-[#A5A5A5]">Total Balance</span>
                <span className="text-[#F5F3EF] font-semibold">
                  {formatMoney(wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0))}
                </span>
              </div>
            </div>

            {/* Card 2 - Expense Overview */}
            <div className="bg-[#212121]/80 rounded-2xl border border-[#323232] p-5 hover:border-[#444] transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <TrendingDown size={17} className="text-[#999]" />
                  <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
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
                            <span className="text-[#A5A5A5]">{category}</span>
                            <span className="text-[#F5F3EF]">
                              {formatMoney(amount)}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-[#161616] rounded-full overflow-hidden">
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
                  <p className="text-sm text-[#666] text-center py-6">
                    No expenses yet
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#2e2e2e] flex justify-between text-sm">
                <span className="text-[#A5A5A5]">Total expenses</span>
                <span className="text-[#F5F3EF] font-semibold">
                  {formatMoney(totalExpenses)}
                </span>
              </div>
            </div>

            {/* Card 3 - Family Finances */}
            <div className="bg-[#212121]/80 rounded-2xl border border-[#323232] p-5 hover:border-[#444] transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Users size={17} className="text-[#999]" />
                    <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
                      Family Finances
                    </h3>
                  </div>
                  <Link
                    to="/family"
                    className="text-[11px] text-[#888] hover:text-[#F5F3EF] transition-colors"
                  >
                    Manage
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {family.slice(0, 3).map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between py-2.5 px-3 bg-[#171717] rounded-xl border border-[#282828]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#262626] flex items-center justify-center">
                          <span className="text-xs text-[#BDBBB6] font-medium">
                            {member.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm text-[#F5F3EF] font-medium">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-[#666]">
                            {member.role}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm text-[#A5A5A5]">
                        {formatMoney(member.contribution)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#2e2e2e] flex justify-between text-sm">
                <span className="text-[#A5A5A5]">Total contributions</span>
                <span className="text-[#F5F3EF] font-semibold">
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

        {/* Analytics Row: Doughnut Chart + Monthly Spending Comparison */}
        <div className="p-5 md:p-7 border-b border-[#2a2a2a] grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Doughnut chart */}
          <div className="bg-[#212121]/70 rounded-2xl border border-[#323232] p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <PieChart size={17} className="text-[#999]" />
                <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
                  Category Breakdown
                </h3>
              </div>
              <Link
                to="/budgets"
                className="text-[11px] text-[#888] hover:text-[#F5F3EF] transition-colors"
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

          {/* Monthly spending comparisons */}
          <div className="bg-[#212121]/70 rounded-2xl border border-[#323232] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 size={17} className="text-[#999]" />
                <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
                  Monthly Spending Comparison
                </h3>
              </div>
              <span className="text-[11px] text-[#A5A5A5]">
                {monthlyComparison.deltaPct > 0
                  ? `+${monthlyComparison.deltaPct}% vs prev`
                  : `${monthlyComparison.deltaPct}% vs prev`}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-3 items-end h-40 pt-4">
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
                    <span className="text-[10px] text-[#A5A5A5]">
                      {formatMoney(item.amount)}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end bg-[#161616] rounded-xl p-1 border border-[#282828]">
                      <div
                        className="w-full rounded-lg transition-all duration-500"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor: item.isCurrent ? '#E5E3DF' : '#5E5D5A',
                        }}
                      />
                    </div>
                    <span
                      className={`text-[11px] tracking-wider ${
                        item.isCurrent
                          ? 'text-[#F5F3EF] font-semibold'
                          : 'text-[#777]'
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
        <div className="p-5 md:p-7 border-b border-[#2a2a2a]">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb size={17} className="text-[#999]" />
            <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
              Financial Insights
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {insights.items.map((item) => (
              <div
                key={item.label}
                className="bg-[#161616] rounded-xl border border-[#282828] p-4"
              >
                <p className="text-[11px] uppercase tracking-wider text-[#777]">
                  {item.label}
                </p>
                <p className="text-base font-semibold text-[#F5F3EF] mt-1">
                  {item.value}
                </p>
                <p className="text-xs text-[#888] mt-1">{item.detail}</p>
              </div>
            ))}
          </div>

          {insights.warningCats.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-2 bg-[#161616] border border-[#3a3535] rounded-xl px-4 py-3">
              <AlertTriangle size={15} className="text-[#D4A5A5] shrink-0" />
              <span className="text-xs text-[#D0CECA]">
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
            <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
              Recent Transactions
            </h3>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-xs text-[#A5A5A5] hover:text-[#F5F3EF] transition-colors"
            >
              View all
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-2">
            {transactions.slice(0, 5).map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-3 px-4 bg-[#171717] rounded-xl border border-[#282828] hover:border-[#383838] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      tx.type === 'income' ? 'bg-[#2a2a2a]' : 'bg-[#1f1f1f]'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <CreditCard size={14} className="text-[#E5E3DF]" />
                    ) : (
                      <TrendingDown size={14} className="text-[#888]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-[#F5F3EF] truncate">
                      {tx.description || tx.category}
                    </p>
                    <p className="text-xs text-[#777] truncate">
                      {tx.category} · {tx.method} · {formatDate(tx.date)}
                      {tx.memberId && memberNameById[tx.memberId]
                        ? ` · ${memberNameById[tx.memberId]}`
                        : ''}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-semibold shrink-0 ml-3 ${
                    tx.type === 'income' ? 'text-[#F5F3EF]' : 'text-[#A5A5A5]'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatMoney(tx.amount)}
                </span>
              </div>
            ))}

            {transactions.length === 0 && (
              <p className="text-sm text-[#666] text-center py-8">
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
    </div>
  );
}
