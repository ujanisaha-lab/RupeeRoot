import React, { useState } from 'react';
import { X, Plus, Trash2, Edit3, Check, Smartphone, Banknote, Landmark } from 'lucide-react';
import { useApp } from '../context/AppContext';

const WALLET_TYPES = [
  { value: 'digital', rawType: 'UPI', label: 'UPI', icon: Smartphone },
  { value: 'bank', rawType: 'Bank', label: 'Bank', icon: Landmark },
  { value: 'cash', rawType: 'Cash', label: 'Cash', icon: Banknote },
];

export default function WalletModal({ isOpen, onClose }) {
  const { wallets, addWallet, updateWallet, removeWallet, formatMoney } = useApp();

  const [name, setName] = useState('');
  const [walletType, setWalletType] = useState('digital');
  const [institution, setInstitution] = useState('');
  const [balance, setBalance] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editBalance, setEditBalance] = useState('');
  const [editName, setEditName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleAdd(e) {
    e.preventDefault();
    if (submitting) return;
    if (!name.trim()) {
      setError('Enter a wallet or account name.');
      return;
    }
    const selectedType = WALLET_TYPES.find((t) => t.value === walletType) || WALLET_TYPES[0];
    setSubmitting(true);
    setError('');
    try {
      await addWallet({
        name: name.trim(),
        type: selectedType.value,
        rawType: selectedType.rawType,
        institution: institution.trim(),
        balance: Number(balance) || 0,
      });
      setName('');
      setInstitution('');
      setBalance('');
    } catch (err) {
      setError(err.message || 'Could not add wallet.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(id) {
    if (submitting || !editName.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await updateWallet(id, {
        name: editName.trim(),
        balance: Number(editBalance) || 0,
      });
      setEditingId(null);
    } catch (err) {
      setError(err.message || 'Could not update wallet.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (submitting || wallets.length <= 1) return;
    setSubmitting(true);
    setError('');
    try {
      await removeWallet(id);
    } catch (err) {
      setError(err.message || 'Could not delete wallet.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-[#FFFFFF] rounded-2xl border border-[#E6E0D4] shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-[#E6E0D4]">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">
              Wallets &amp; Accounts
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Manage your UPI, Bank, and Cash accounts
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#FAF7F2] transition-colors"
            aria-label="Close wallet manager"
          >
            <X size={18} className="text-[#475569]" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <div className="space-y-2.5">
            {wallets.map((w) => {
              const Icon =
                w.type === 'bank'
                  ? Landmark
                  : w.type === 'cash'
                  ? Banknote
                  : Smartphone;

              return (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-3 p-3.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl"
                >
                  {editingId === w.id ? (
                    <div className="flex-1 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 min-w-[120px] px-3 py-1.5 bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg text-sm text-[#0F172A]"
                      />
                      <input
                        type="number"
                        value={editBalance}
                        onChange={(e) => setEditBalance(e.target.value)}
                        className="w-28 px-3 py-1.5 bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg text-sm text-[#0F172A]"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(w.id)}
                        className="p-1.5 rounded-lg bg-[#0F766E] text-[#FAF7F2]"
                        aria-label="Save wallet"
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded-lg bg-[#FFFFFF] border border-[#E6E0D4]"
                        aria-label="Cancel"
                      >
                        <X size={14} className="text-[#475569]" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] flex items-center justify-center shrink-0">
                          <Icon size={15} className="text-[#0F766E]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">
                            {w.name}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {w.rawType || (w.type === 'cash' ? 'Cash' : w.type === 'bank' ? 'Bank' : 'UPI')}
                            {w.institution ? ` · ${w.institution}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-bold text-[#0F172A]">
                          {formatMoney(w.balance)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(w.id);
                            setEditName(w.name);
                            setEditBalance(String(w.balance));
                          }}
                          className="p-1.5 rounded-lg hover:bg-[#FFFFFF] text-[#475569] hover:text-[#0F766E]"
                          title="Edit wallet"
                        >
                          <Edit3 size={13} />
                        </button>
                        {wallets.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDelete(w.id)}
                            className="p-1.5 rounded-lg hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#DC2626]"
                            title="Delete wallet"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAdd}
            className="pt-4 border-t border-[#E6E0D4] space-y-3"
          >
            <h3 className="text-xs font-bold text-[#0F172A] uppercase tracking-wider">
              Add New Account
            </h3>

            <div className="grid grid-cols-3 gap-2">
              {WALLET_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setWalletType(t.value)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                    walletType === t.value
                      ? 'bg-[#ECFDF5] text-[#0F766E] border-[#0F766E]/40'
                      : 'bg-[#FAF7F2] text-[#475569] border-[#E6E0D4]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Account name (e.g. HDFC Savings)"
                className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
              <input
                type="number"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                placeholder="Current balance"
                className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            {walletType === 'bank' && (
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Bank name (optional, e.g. SBI, HDFC)"
                className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-[#0F766E] hover:bg-[#0D655E] rounded-xl text-sm font-semibold text-[#FAF7F2] flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Plus size={15} />
              {submitting ? 'Adding...' : 'Add Wallet / Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
