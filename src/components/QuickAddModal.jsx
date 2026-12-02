import React, { useState } from 'react';
import {
  X,
  Plus,
  Save,
  ArrowUpCircle,
  ArrowDownCircle,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CURRENCY_CONFIG,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../utils/helpers';

function QuickAddForm({ onClose, initialTransaction }) {
  const {
    addTransaction,
    updateTransactionById,
    allExpenseCategories,
    family,
    wallets,
    preferences,
  } = useApp();

  const isEditing = Boolean(initialTransaction?.id);
  const currencySymbol =
    (CURRENCY_CONFIG[preferences?.currency] || CURRENCY_CONFIG.INR).symbol;
  const today = new Date().toISOString().split('T')[0];

  const [type, setType] = useState(initialTransaction?.type || 'expense');
  const [amount, setAmount] = useState(
    initialTransaction?.amount !== undefined
      ? String(initialTransaction.amount)
      : ''
  );
  const [category, setCategory] = useState(initialTransaction?.category || '');
  const [method, setMethod] = useState(initialTransaction?.method || 'UPI');
  const [walletId, setWalletId] = useState(
    initialTransaction?.walletId || wallets[0]?.id || ''
  );
  const [date, setDate] = useState(initialTransaction?.date || today);
  const [description, setDescription] = useState(
    initialTransaction?.description || ''
  );
  const [memberId, setMemberId] = useState(
    initialTransaction?.memberId || family[0]?.id || ''
  );
  const [isShared, setIsShared] = useState(
    initialTransaction?.isShared ?? true
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
        walletId: walletId || null,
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

  return (
    <div className="relative w-full max-w-md bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
      <div className="flex items-center justify-between p-5 border-b border-[#E6E0D4]">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">
            {isEditing ? 'Edit Transaction' : 'Quick Add'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isEditing
              ? 'Update details and recalculate totals'
              : 'Log a household expense or income'}
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-[#FAF7F2] transition-colors"
          aria-label="Close modal"
        >
          <X size={18} className="text-[#475569]" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {submitError && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            {submitError}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setType('expense');
              setCategory('');
            }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              type === 'expense'
                ? 'bg-[#0F172A] text-[#FAF7F2] border-[#0F172A]'
                : 'bg-[#FAF7F2] text-[#475569] border-[#E6E0D4] hover:border-[#CBD5E1]'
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
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              type === 'income'
                ? 'bg-[#0F766E] text-[#FAF7F2] border-[#0F766E]'
                : 'bg-[#FAF7F2] text-[#475569] border-[#E6E0D4] hover:border-[#CBD5E1]'
            }`}
          >
            <ArrowUpCircle size={16} />
            Income
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
            Amount ({currencySymbol})
          </label>
          <input
            type="number"
            min="1"
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="w-full px-4 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-[#0F172A] text-lg font-semibold placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E] transition-colors"
          />
          {errors.amount && (
            <p className="text-[#DC2626] text-xs mt-1">{errors.amount}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E] transition-colors cursor-pointer"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="text-[#DC2626] text-xs mt-1">{errors.category}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
              Member
            </label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E] transition-colors cursor-pointer"
            >
              {family.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                    method === m
                      ? 'bg-[#ECFDF5] text-[#0F766E] border-[#0F766E]/40'
                      : 'bg-[#FAF7F2] text-[#475569] border-[#E6E0D4] hover:border-[#CBD5E1]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E] transition-colors"
            />
            {errors.date && (
              <p className="text-[#DC2626] text-xs mt-1">{errors.date}</p>
            )}
          </div>
        </div>

        {wallets.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
              Wallet / Account
            </label>
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E] transition-colors cursor-pointer"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.rawType || (w.type === 'cash' ? 'Cash' : w.type === 'bank' ? 'Bank' : 'UPI')})
                </option>
              ))}
            </select>
          </div>
        )}

        {type === 'expense' && (
          <label className="flex items-center justify-between px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl cursor-pointer hover:border-[#CBD5E1] transition-colors">
            <div className="flex items-center gap-2.5">
              <Users size={15} className="text-[#0F766E]" />
              <div>
                <p className="text-xs font-semibold text-[#0F172A]">
                  Shared household expense
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Split evenly across family members
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isShared}
              onChange={(e) => setIsShared(e.target.checked)}
              className="w-4 h-4 accent-[#0F766E] cursor-pointer"
            />
          </label>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1.5 uppercase tracking-wider">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a note..."
            className="w-full px-4 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E] transition-colors"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] rounded-xl font-semibold tracking-wide transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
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
  );
}

export default function QuickAddModal({
  isOpen,
  onClose,
  initialTransaction = null,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs"
        onClick={onClose}
      />
      <QuickAddForm
        key={initialTransaction?.id || 'new'}
        onClose={onClose}
        initialTransaction={initialTransaction}
      />
    </div>
  );
}
