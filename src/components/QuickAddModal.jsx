import React, { useState, useEffect } from 'react';
import { X, Plus, Save, ArrowUpCircle, ArrowDownCircle, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CURRENCY_CONFIG,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../utils/helpers';

export default function QuickAddModal({
  isOpen,
  onClose,
  initialTransaction = null,
}) {
  const {
    addTransaction,
    updateTransactionById,
    allExpenseCategories,
    family,
    preferences,
  } = useApp();

  const isEditing = Boolean(initialTransaction?.id);
  const currencySymbol =
    (CURRENCY_CONFIG[preferences?.currency] || CURRENCY_CONFIG.INR).symbol;

  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [method, setMethod] = useState('UPI');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [memberId, setMemberId] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const today = new Date().toISOString().split('T')[0];
    if (initialTransaction) {
      setType(initialTransaction.type || 'expense');
      setAmount(String(initialTransaction.amount ?? ''));
      setCategory(initialTransaction.category || '');
      setMethod(initialTransaction.method || 'UPI');
      setDate(initialTransaction.date || today);
      setDescription(initialTransaction.description || '');
      setMemberId(initialTransaction.memberId || family[0]?.id || '');
      setIsShared(initialTransaction.isShared ?? true);
    } else {
      setType('expense');
      setAmount('');
      setCategory('');
      setMethod('UPI');
      setDate(today);
      setDescription('');
      setMemberId(family[0]?.id || '');
      setIsShared(true);
    }
    setErrors({});
    setSubmitError('');
  }, [isOpen, initialTransaction, family]);

  const categories =
    type === 'expense' ? allExpenseCategories : INCOME_CATEGORIES;

  function validate() {
    const errs = {};
    if (!amount || Number.isNaN(Number(amount)) || Number(amount) <= 0) {
      errs.amount = 'Enter a valid amount greater than 0';
    }
    if (!category) errs.category = 'Select a category';
    if (!date) errs.date = 'Select a date';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting || !validate()) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        type,
        amount: Number(amount),
        category,
        method,
        date,
        description: description.trim(),
        memberId: memberId || family[0]?.id || null,
        isShared: type === 'expense' ? isShared : true,
      };

      if (isEditing) {
        await updateTransactionById(initialTransaction.id, payload);
      } else {
        await addTransaction(payload);
      }
      onClose();
    } catch (err) {
      setSubmitError(err.message || 'Could not save transaction.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-[#1a1a1a] rounded-2xl border border-[#333] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-[#2a2a2a]">
          <div>
            <h2 className="text-lg font-semibold text-[#F5F3EF] tracking-wide">
              {isEditing ? 'Edit Transaction' : 'Quick Add'}
            </h2>
            <p className="text-xs text-[#777] mt-0.5">
              {isEditing
                ? 'Update details and recalculate totals'
                : 'Log a household expense or income'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#2a2a2a] transition-colors"
            aria-label="Close modal"
          >
            <X size={18} className="text-[#A5A5A5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {submitError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#241a1a] border border-[#4a3232] text-xs text-[#E0B8B8]">
              {submitError}
            </div>
          )}

          {/* Type Toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setCategory('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${
                type === 'expense'
                  ? 'bg-[#2e2e2e] text-[#F5F3EF] border border-[#555]'
                  : 'bg-[#121212] text-[#A5A5A5] border border-[#262626] hover:border-[#444]'
              }`}
            >
              <ArrowDownCircle size={16} />
              Expense
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setCategory('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${
                type === 'income'
                  ? 'bg-[#2e2e2e] text-[#F5F3EF] border border-[#555]'
                  : 'bg-[#121212] text-[#A5A5A5] border border-[#262626] hover:border-[#444]'
              }`}
            >
              <ArrowUpCircle size={16} />
              Income
            </button>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
              Amount ({currencySymbol})
            </label>
            <input
              type="number"
              min="1"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full px-4 py-2.5 bg-[#111] border border-[#2e2e2e] rounded-xl text-[#F5F3EF] text-lg placeholder-[#555] focus:outline-none focus:border-[#666] transition-colors"
            />
            {errors.amount && (
              <p className="text-[#D4A5A5] text-xs mt-1">{errors.amount}</p>
            )}
          </div>

          {/* Category & Member */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#111] border border-[#2e2e2e] rounded-xl text-sm text-[#F5F3EF] focus:outline-none focus:border-[#666] transition-colors cursor-pointer"
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-[#D4A5A5] text-xs mt-1">{errors.category}</p>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                Member
              </label>
              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#111] border border-[#2e2e2e] rounded-xl text-sm text-[#F5F3EF] focus:outline-none focus:border-[#666] transition-colors cursor-pointer"
              >
                {family.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Payment Method & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`py-2.5 rounded-xl text-sm font-medium transition-all ${
                      method === m
                        ? 'bg-[#2e2e2e] text-[#F5F3EF] border border-[#555]'
                        : 'bg-[#111] text-[#A5A5A5] border border-[#262626] hover:border-[#444]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#111] border border-[#2e2e2e] rounded-xl text-sm text-[#F5F3EF] focus:outline-none focus:border-[#666] transition-colors"
              />
              {errors.date && (
                <p className="text-[#D4A5A5] text-xs mt-1">{errors.date}</p>
              )}
            </div>
          </div>

          {/* Shared toggle for expenses */}
          {type === 'expense' && (
            <label className="flex items-center justify-between px-3.5 py-2.5 bg-[#141414] border border-[#262626] rounded-xl cursor-pointer hover:border-[#383838] transition-colors">
              <div className="flex items-center gap-2.5">
                <Users size={15} className="text-[#999]" />
                <div>
                  <p className="text-xs font-medium text-[#F5F3EF]">
                    Shared household expense
                  </p>
                  <p className="text-[11px] text-[#777]">
                    Split evenly across family members
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isShared}
                onChange={(e) => setIsShared(e.target.checked)}
                className="w-4 h-4 accent-[#888] cursor-pointer"
              />
            </label>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1.5 uppercase tracking-wider">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a note..."
              className="w-full px-4 py-2.5 bg-[#111] border border-[#2e2e2e] rounded-xl text-sm text-[#F5F3EF] placeholder-[#555] focus:outline-none focus:border-[#666] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#2e2e2e] hover:bg-[#3a3a3a] border border-[#555] text-[#F5F3EF] rounded-xl font-medium tracking-wide transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isEditing ? <Save size={17} /> : <Plus size={18} />}
            {submitting
              ? 'Saving...'
              : isEditing
              ? 'Save Changes'
              : `Add ${type === 'expense' ? 'Expense' : 'Income'}`}
          </button>
        </form>
      </div>
    </div>
  );
}
