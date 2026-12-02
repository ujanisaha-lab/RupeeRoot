import React, { useState } from 'react';
import {
  PiggyBank,
  Edit3,
  Check,
  X,
  Plus,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EXPENSE_CATEGORIES, getCategoryColor } from '../utils/helpers';

export default function BudgetsPage() {
  const {
    budget,
    updateBudget,
    totalExpenses,
    remainingBudget,
    expensesByCategory,
    allExpenseCategories,
    formatMoney,
    t,
  } = useApp();

  const [editingTotal, setEditingTotal] = useState(false);
  const [newTotal, setNewTotal] = useState(budget.total);

  const [editingCat, setEditingCat] = useState(null);
  const [catLimitInput, setCatLimitInput] = useState('');

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryLimit, setNewCategoryLimit] = useState('');
  const [catError, setCatError] = useState('');

  const categoryLimits = budget.categoryLimits || {};
  const customCategories = budget.customCategories || [];

  function handleSaveTotal() {
    const val = Number(newTotal);
    if (val > 0) {
      updateBudget({ ...budget, total: val });
    }
    setEditingTotal(false);
  }

  function startEditCategoryLimit(cat) {
    setEditingCat(cat);
    setCatLimitInput(String(categoryLimits[cat] ?? ''));
  }

  function saveCategoryLimit(cat) {
    const parsed = Number(catLimitInput);
    const updatedLimits = { ...categoryLimits };
    if (!catLimitInput || parsed <= 0) {
      delete updatedLimits[cat];
    } else {
      updatedLimits[cat] = parsed;
    }
    updateBudget({ ...budget, categoryLimits: updatedLimits });
    setEditingCat(null);
  }

  function handleAddCustomCategory(e) {
    e.preventDefault();
    const clean = newCategoryName.trim();
    if (!clean) {
      setCatError('Enter a category name');
      return;
    }
    if (
      allExpenseCategories.some((c) => c.toLowerCase() === clean.toLowerCase())
    ) {
      setCatError('Category already exists');
      return;
    }
    const updatedCustom = [...customCategories, clean];
    const updatedLimits = { ...categoryLimits };
    if (Number(newCategoryLimit) > 0) {
      updatedLimits[clean] = Number(newCategoryLimit);
    }
    updateBudget({
      ...budget,
      customCategories: updatedCustom,
      categoryLimits: updatedLimits,
    });
    setNewCategoryName('');
    setNewCategoryLimit('');
    setCatError('');
  }

  function removeCustomCategory(cat) {
    const updatedCustom = customCategories.filter((c) => c !== cat);
    const updatedLimits = { ...categoryLimits };
    delete updatedLimits[cat];
    updateBudget({
      ...budget,
      customCategories: updatedCustom,
      categoryLimits: updatedLimits,
    });
  }

  const safeBudgetTotal = Math.max(Number(budget.total) || 0, 1);
  const overallPct = Math.round((totalExpenses / safeBudgetTotal) * 100);
  const overallBarWidth = Math.min(overallPct, 100);
  const isOverallWarning = overallPct >= 80;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E6E0D4] shadow-sm overflow-hidden">
        <div className="p-5 md:p-7 border-b border-[#E6E0D4] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0F172A] tracking-tight">
              {t('budgets.title')}
            </h1>
            <p className="text-xs text-[#475569] mt-1">
              {t('budgets.subtitle')}
            </p>
          </div>
          {isOverallWarning && (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                overallPct >= 100
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                  : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
              }`}
            >
              <AlertTriangle size={14} />
              {overallPct >= 100
                ? 'Monthly budget exceeded'
                : `${overallPct}% of monthly budget used`}
            </div>
          )}
        </div>

        <div className="p-5 md:p-7 border-b border-[#E6E0D4] bg-[#FAF7F2]/50">
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <PiggyBank size={20} className="text-[#0F766E]" />
                <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
                  Monthly Budget ({budget.month || 'NOV'})
                </h3>
              </div>
              {!editingTotal ? (
                <button
                  onClick={() => {
                    setEditingTotal(true);
                    setNewTotal(budget.total);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EFE6] border border-[#E6E0D4] text-xs font-semibold text-[#0F172A] transition-colors"
                >
                  <Edit3 size={13} />
                  Edit Limit
                </button>
              ) : (
                <div className="flex gap-1.5">
                  <button
                    onClick={handleSaveTotal}
                    className="p-2 rounded-lg bg-[#0F766E] text-[#FAF7F2] transition-colors"
                    aria-label="Save budget"
                  >
                    <Check size={15} />
                  </button>
                  <button
                    onClick={() => setEditingTotal(false)}
                    className="p-2 rounded-lg bg-[#FAF7F2] border border-[#E6E0D4] transition-colors"
                    aria-label="Cancel editing"
                  >
                    <X size={15} className="text-[#475569]" />
                  </button>
                </div>
              )}
            </div>

            {editingTotal && (
              <div className="mb-5">
                <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
                  Monthly Budget Limit
                </label>
                <input
                  type="number"
                  min="1"
                  value={newTotal}
                  onChange={(e) => setNewTotal(e.target.value)}
                  className="w-full max-w-xs px-4 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-[#0F172A] font-semibold focus:outline-none focus:border-[#0F766E] transition-colors"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
              <div className="bg-[#FAF7F2] rounded-xl p-4 border border-[#E6E0D4]">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-1">
                  Total Budget
                </p>
                <p className="text-xl font-extrabold text-[#0F172A]">
                  {formatMoney(budget.total)}
                </p>
              </div>
              <div className="bg-[#FAF7F2] rounded-xl p-4 border border-[#E6E0D4]">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-1">
                  Spent
                </p>
                <p className="text-xl font-extrabold text-[#0F172A]">
                  {formatMoney(totalExpenses)}
                </p>
              </div>
              <div className="bg-[#FAF7F2] rounded-xl p-4 border border-[#E6E0D4]">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-1">
                  {remainingBudget >= 0 ? 'Remaining' : 'Overspent'}
                </p>
                <p
                  className={`text-xl font-extrabold ${
                    remainingBudget >= 0 ? 'text-[#0F766E]' : 'text-[#DC2626]'
                  }`}
                >
                  {formatMoney(Math.abs(remainingBudget))}
                </p>
              </div>
            </div>

            <div className="w-full h-3 bg-[#E6E0D4] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${overallBarWidth}%`,
                  background:
                    overallPct >= 100
                      ? '#DC2626'
                      : 'linear-gradient(90deg, #0F766E, #059669)',
                }}
              />
            </div>
            <p className="text-xs font-medium text-[#64748B] mt-2">
              {overallPct}% of total monthly budget used
            </p>
          </div>
        </div>

        <div className="p-5 md:p-7 border-b border-[#E6E0D4]">
          <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-3">
            Add Custom Spending Category
          </h3>
          <form
            onSubmit={handleAddCustomCategory}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => {
                setNewCategoryName(e.target.value);
                setCatError('');
              }}
              placeholder="Category name (e.g. Childcare, Pets)"
              className="flex-1 px-4 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
            />
            <input
              type="number"
              min="0"
              value={newCategoryLimit}
              onChange={(e) => setNewCategoryLimit(e.target.value)}
              placeholder="Monthly limit (optional)"
              className="sm:w-52 px-4 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-sm font-semibold rounded-xl transition-all"
            >
              <Plus size={16} />
              Add Category
            </button>
          </form>
          {catError && (
            <p className="text-xs text-[#DC2626] mt-2">{catError}</p>
          )}
        </div>

        <div className="p-5 md:p-7">
          <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider mb-4">
            Category Limits &amp; Usage
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {allExpenseCategories.map((category, idx) => {
              const spent = expensesByCategory[category] || 0;
              const limit = categoryLimits[category] || 0;
              const isCustom = !EXPENSE_CATEGORIES.includes(category);
              const pct = limit > 0 ? Math.round((spent / limit) * 100) : null;
              const barPct =
                pct !== null
                  ? Math.min(pct, 100)
                  : Math.min(Math.round((spent / safeBudgetTotal) * 100), 100);
              const remaining = limit > 0 ? limit - spent : null;
              const isWarning = pct !== null && pct >= 80;
              const isExceeded = pct !== null && pct >= 100;

              return (
                <div
                  key={category}
                  className={`bg-[#FAF7F2] rounded-2xl p-4 border transition-colors ${
                    isExceeded
                      ? 'border-[#FECACA]'
                      : isWarning
                      ? 'border-[#FDE68A]'
                      : 'border-[#E6E0D4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#0F172A] truncate">
                          {category}
                        </span>
                        {isCustom && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#0F766E]">
                            Custom
                          </span>
                        )}
                        {isWarning && (
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded ${
                              isExceeded
                                ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                : 'bg-[#FFFBEB] text-[#92400E]'
                            }`}
                          >
                            <AlertTriangle size={10} />
                            {isExceeded ? 'Over limit' : 'Near limit'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Spent:{' '}
                        <span className="text-[#0F172A] font-semibold">
                          {formatMoney(spent)}
                        </span>
                        {limit > 0 ? (
                          <>
                            {' '}· Limit:{' '}
                            <span className="text-[#0F172A] font-semibold">
                              {formatMoney(limit)}
                            </span>
                          </>
                        ) : (
                          ' · No cap set'
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {editingCat === category ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            value={catLimitInput}
                            onChange={(e) => setCatLimitInput(e.target.value)}
                            placeholder="Limit"
                            className="w-24 px-2 py-1 bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg text-xs text-[#0F172A] focus:outline-none"
                          />
                          <button
                            onClick={() => saveCategoryLimit(category)}
                            className="p-1.5 rounded-lg bg-[#0F766E] text-[#FAF7F2]"
                            aria-label="Save category limit"
                          >
                            <Check size={13} />
                          </button>
                          <button
                            onClick={() => setEditingCat(null)}
                            className="p-1.5 rounded-lg bg-[#FFFFFF] border border-[#E6E0D4]"
                            aria-label="Cancel"
                          >
                            <X size={13} className="text-[#475569]" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => startEditCategoryLimit(category)}
                            className="p-1.5 rounded-lg hover:bg-[#FFFFFF] text-[#475569] hover:text-[#0F766E] transition-colors"
                            title="Set category limit"
                          >
                            <Edit3 size={13} />
                          </button>
                          {isCustom && (
                            <button
                              onClick={() => removeCustomCategory(category)}
                              className="p-1.5 rounded-lg hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#DC2626] transition-colors"
                              title="Remove custom category"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="w-full h-1.5 bg-[#E6E0D4] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: isExceeded
                          ? '#DC2626'
                          : getCategoryColor(category, idx),
                      }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-[#64748B] mt-2">
                    <span>
                      {pct !== null
                        ? `${pct}% of category limit`
                        : `${Math.round((spent / safeBudgetTotal) * 100)}% of total budget`}
                    </span>
                    {remaining !== null && (
                      <span
                        className={`font-semibold ${
                          remaining < 0 ? 'text-[#DC2626]' : 'text-[#0F766E]'
                        }`}
                      >
                        {remaining >= 0
                          ? `${formatMoney(remaining)} left`
                          : `${formatMoney(Math.abs(remaining))} over`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
