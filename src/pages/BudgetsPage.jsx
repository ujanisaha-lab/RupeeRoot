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
      <div className="bg-[#1a1a1a]/85 backdrop-blur-sm rounded-3xl border border-[#2c2c2c] shadow-2xl overflow-hidden">
        <div className="p-5 md:p-7 border-b border-[#2a2a2a] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1
              className="text-xl md:text-2xl font-bold text-[#F5F3EF] tracking-wide"
              style={{
                fontFamily: "'Impact', 'Arial Black', sans-serif",
                letterSpacing: '0.05em',
              }}
            >
              BUDGET MANAGEMENT
            </h1>
            <p className="text-xs text-[#A5A5A5] mt-1">
              Configure your monthly cap, custom categories, and category limits
            </p>
          </div>
          {isOverallWarning && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#221c1c] border border-[#4a3535] text-xs text-[#E0B8B8]">
              <AlertTriangle size={14} />
              {overallPct >= 100
                ? 'Monthly budget exceeded'
                : `${overallPct}% of monthly budget used`}
            </div>
          )}
        </div>

        {/* Monthly Budget Overview */}
        <div className="p-5 md:p-7 border-b border-[#2a2a2a]">
          <div className="bg-[#212121]/80 rounded-2xl border border-[#323232] p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <PiggyBank size={20} className="text-[#999]" />
                <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider">
                  Monthly Budget ({budget.month || 'NOV'})
                </h3>
              </div>
              {!editingTotal ? (
                <button
                  onClick={() => {
                    setEditingTotal(true);
                    setNewTotal(budget.total);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-xs text-[#F5F3EF] transition-colors"
                >
                  <Edit3 size={13} />
                  Edit Limit
                </button>
              ) : (
                <div className="flex gap-1.5">
                  <button
                    onClick={handleSaveTotal}
                    className="p-2 rounded-lg bg-[#2e2e2e] hover:bg-[#3a3a3a] border border-[#555] transition-colors"
                    aria-label="Save budget"
                  >
                    <Check size={15} className="text-[#F5F3EF]" />
                  </button>
                  <button
                    onClick={() => setEditingTotal(false)}
                    className="p-2 rounded-lg bg-[#181818] hover:bg-[#262626] border border-[#333] transition-colors"
                    aria-label="Cancel editing"
                  >
                    <X size={15} className="text-[#A5A5A5]" />
                  </button>
                </div>
              )}
            </div>

            {editingTotal && (
              <div className="mb-5">
                <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                  Monthly Budget Limit
                </label>
                <input
                  type="number"
                  min="1"
                  value={newTotal}
                  onChange={(e) => setNewTotal(e.target.value)}
                  className="w-full max-w-xs px-4 py-2.5 bg-[#121212] border border-[#383838] rounded-xl text-[#F5F3EF] focus:outline-none focus:border-[#666] transition-colors"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
              <div className="bg-[#161616] rounded-xl p-4 border border-[#282828]">
                <p className="text-[11px] text-[#777] uppercase tracking-wider mb-1">
                  Total Budget
                </p>
                <p className="text-xl font-bold text-[#F5F3EF]">
                  {formatMoney(budget.total)}
                </p>
              </div>
              <div className="bg-[#161616] rounded-xl p-4 border border-[#282828]">
                <p className="text-[11px] text-[#777] uppercase tracking-wider mb-1">
                  Spent
                </p>
                <p className="text-xl font-bold text-[#D8D6D2]">
                  {formatMoney(totalExpenses)}
                </p>
              </div>
              <div className="bg-[#161616] rounded-xl p-4 border border-[#282828]">
                <p className="text-[11px] text-[#777] uppercase tracking-wider mb-1">
                  {remainingBudget >= 0 ? 'Remaining' : 'Overspent'}
                </p>
                <p
                  className={`text-xl font-bold ${
                    remainingBudget >= 0 ? 'text-[#F5F3EF]' : 'text-[#D4A5A5]'
                  }`}
                >
                  {formatMoney(Math.abs(remainingBudget))}
                </p>
              </div>
            </div>

            <div className="w-full h-3 bg-[#111] rounded-full overflow-hidden border border-[#2a2a2a]">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${overallBarWidth}%`,
                  background:
                    overallPct >= 100
                      ? 'linear-gradient(90deg, #888, #D4A5A5)'
                      : 'linear-gradient(90deg, #4b4b4b, #A5A5A5)',
                }}
              />
            </div>
            <p className="text-xs text-[#777] mt-2">
              {overallPct}% of total monthly budget used
            </p>
          </div>
        </div>

        {/* Add Custom Category */}
        <div className="p-5 md:p-7 border-b border-[#2a2a2a]">
          <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider mb-3">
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
              className="flex-1 px-4 py-2.5 bg-[#121212] border border-[#2e2e2e] rounded-xl text-sm text-[#F5F3EF] placeholder-[#555] focus:outline-none focus:border-[#555]"
            />
            <input
              type="number"
              min="0"
              value={newCategoryLimit}
              onChange={(e) => setNewCategoryLimit(e.target.value)}
              placeholder="Monthly limit (optional)"
              className="sm:w-52 px-4 py-2.5 bg-[#121212] border border-[#2e2e2e] rounded-xl text-sm text-[#F5F3EF] placeholder-[#555] focus:outline-none focus:border-[#555]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-[#F5F3EF] text-sm font-medium rounded-xl transition-all"
            >
              <Plus size={16} />
              Add Category
            </button>
          </form>
          {catError && (
            <p className="text-xs text-[#D4A5A5] mt-2">{catError}</p>
          )}
        </div>

        {/* Category Limits & Usage */}
        <div className="p-5 md:p-7">
          <h3 className="text-xs font-semibold text-[#F5F3EF] uppercase tracking-wider mb-4">
            Category Limits & Usage
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {allExpenseCategories.map((category, idx) => {
              const spent = expensesByCategory[category] || 0;
              const limit = categoryLimits[category] || 0;
              const isCustom = !EXPENSE_CATEGORIES.includes(category);
              const pct = limit > 0 ? Math.round((spent / limit) * 100) : null;
              const barPct = pct !== null ? Math.min(pct, 100) : Math.min(Math.round((spent / safeBudgetTotal) * 100), 100);
              const remaining = limit > 0 ? limit - spent : null;
              const isWarning = pct !== null && pct >= 80;
              const isExceeded = pct !== null && pct >= 100;

              return (
                <div
                  key={category}
                  className={`bg-[#1e1e1e] rounded-2xl p-4 border transition-colors ${
                    isExceeded
                      ? 'border-[#5a3b3b]'
                      : isWarning
                      ? 'border-[#4a4435]'
                      : 'border-[#2a2a2a]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#F5F3EF] truncate">
                          {category}
                        </span>
                        {isCustom && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#2a2a2a] text-[#A5A5A5]">
                            Custom
                          </span>
                        )}
                        {isWarning && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-[#2a1f1f] text-[#E0B8B8]">
                            <AlertTriangle size={10} />
                            {isExceeded ? 'Over limit' : 'Near limit'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#888] mt-0.5">
                        Spent: <span className="text-[#F5F3EF]">{formatMoney(spent)}</span>
                        {limit > 0 ? (
                          <>
                            {' '}· Limit:{' '}
                            <span className="text-[#D0CECA]">{formatMoney(limit)}</span>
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
                            className="w-24 px-2 py-1 bg-[#111] border border-[#444] rounded-lg text-xs text-[#F5F3EF] focus:outline-none"
                          />
                          <button
                            onClick={() => saveCategoryLimit(category)}
                            className="p-1.5 rounded-lg bg-[#2e2e2e] hover:bg-[#3a3a3a]"
                            aria-label="Save category limit"
                          >
                            <Check size={13} className="text-[#F5F3EF]" />
                          </button>
                          <button
                            onClick={() => setEditingCat(null)}
                            className="p-1.5 rounded-lg bg-[#161616] hover:bg-[#262626]"
                            aria-label="Cancel"
                          >
                            <X size={13} className="text-[#A5A5A5]" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => startEditCategoryLimit(category)}
                            className="p-1.5 rounded-lg hover:bg-[#2a2a2a] text-[#888] hover:text-[#F5F3EF] transition-colors"
                            title="Set category limit"
                          >
                            <Edit3 size={13} />
                          </button>
                          {isCustom && (
                            <button
                              onClick={() => removeCustomCategory(category)}
                              className="p-1.5 rounded-lg hover:bg-[#2a2a2a] text-[#777] hover:text-[#D4A5A5] transition-colors"
                              title="Remove custom category"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="w-full h-1.5 bg-[#121212] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: isExceeded
                          ? '#D4A5A5'
                          : getCategoryColor(category, idx),
                      }}
                    />
                  </div>

                  <div className="flex justify-between text-[11px] text-[#777] mt-2">
                    <span>
                      {pct !== null
                        ? `${pct}% of category limit`
                        : `${Math.round((spent / safeBudgetTotal) * 100)}% of total budget`}
                    </span>
                    {remaining !== null && (
                      <span className={remaining < 0 ? 'text-[#D4A5A5]' : 'text-[#A5A5A5]'}>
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
