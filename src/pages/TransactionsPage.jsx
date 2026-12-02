import React, { useState, useMemo } from 'react';
import {
  Trash2,
  Edit3,
  ArrowUpCircle,
  ArrowDownCircle,
  Search,
  Download,
  Plus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDate, INCOME_CATEGORIES } from '../utils/helpers';
import QuickAddModal from '../components/QuickAddModal';

export default function TransactionsPage() {
  const {
    transactions,
    deleteTransactionById,
    allExpenseCategories,
    family,
    formatMoney,
    t,
  } = useApp();

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);

  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const allCategories = useMemo(
    () => Array.from(new Set([...allExpenseCategories, ...INCOME_CATEGORIES])),
    [allExpenseCategories]
  );

  const memberNameById = useMemo(
    () =>
      family.reduce((acc, m) => {
        acc[m.id] = m.name;
        return acc;
      }, {}),
    [family]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && t.category !== categoryFilter)
          return false;
        if (dateFrom && t.date < dateFrom) return false;
        if (dateTo && t.date > dateTo) return false;
        if (q) {
          const hay = `${t.description || ''} ${t.category || ''} ${
            t.method || ''
          } ${memberNameById[t.memberId] || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date_asc') return (a.date || '').localeCompare(b.date || '');
        if (sortBy === 'amount_desc') return Number(b.amount) - Number(a.amount);
        if (sortBy === 'amount_asc') return Number(a.amount) - Number(b.amount);
        return (b.date || '').localeCompare(a.date || '');
      });
  }, [
    transactions,
    typeFilter,
    categoryFilter,
    dateFrom,
    dateTo,
    searchQuery,
    sortBy,
    memberNameById,
  ]);

  const filteredSummary = useMemo(() => {
    const income = filtered
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = filtered
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    return { income, expense };
  }, [filtered]);

  function handleExportCsv() {
    const headers = [
      'Date',
      'Type',
      'Category',
      'Payment Method',
      'Member',
      'Shared',
      'Amount',
      'Description',
    ];
    const escapeCell = (val) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const rows = filtered.map((t) => [
      t.date,
      t.type,
      t.category,
      t.method,
      memberNameById[t.memberId] || 'You',
      t.isShared ? 'Yes' : 'No',
      t.amount,
      t.description || '',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCell).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rupeeroot-transactions-${
      new Date().toISOString().split('T')[0]
    }.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function clearFilters() {
    setTypeFilter('all');
    setCategoryFilter('all');
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setSortBy('date_desc');
  }

  const hasActiveFilters =
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    searchQuery !== '' ||
    dateFrom !== '' ||
    dateTo !== '';

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E6E0D4] shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 md:p-7 border-b border-[#E6E0D4] gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#0F172A] tracking-tight">
              {t('transactions.title')}
            </h1>
            <p className="text-xs text-[#475569] mt-1">
              {t('transactions.subtitle')}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FAF7F2] hover:bg-[#F3EFE6] border border-[#E6E0D4] text-[#0F172A] text-xs font-semibold rounded-xl transition-all disabled:opacity-40"
            >
              <Download size={14} />
              {t('transactions.exportCsv')}
            </button>
            <button
              onClick={() => {
                setEditingTx(null);
                setQuickAddOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0F766E] hover:bg-[#0D655E] text-[#FAF7F2] text-sm font-semibold rounded-xl transition-all shadow-sm"
            >
              <Plus size={15} />
              {t('transactions.addNew')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-5 md:px-7 md:pt-5 md:pb-3 bg-[#FAF7F2]/50">
          <div className="bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Matching Entries
            </p>
            <p className="text-lg font-bold text-[#0F172A] mt-0.5">
              {filtered.length}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Filtered Income
            </p>
            <p className="text-lg font-bold text-[#0F766E] mt-0.5">
              +{formatMoney(filteredSummary.income)}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              Filtered Expenses
            </p>
            <p className="text-lg font-bold text-[#0F172A] mt-0.5">
              -{formatMoney(filteredSummary.expense)}
            </p>
          </div>
        </div>

        <div className="p-5 md:px-7 md:py-4 space-y-3 border-b border-[#E6E0D4]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search description, category, method..."
                className="w-full pl-9 pr-4 py-2 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              >
                <option value="all">All Categories</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E6E0D4] rounded-xl text-sm text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              >
                <option value="date_desc">Sort: Newest First</option>
                <option value="date_asc">Sort: Oldest First</option>
                <option value="amount_desc">Sort: Highest Amount</option>
                <option value="amount_asc">Sort: Lowest Amount</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {['all', 'expense', 'income'].map((f) => (
                <button
                  key={f}
                  onClick={() => setTypeFilter(f)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all border ${
                    typeFilter === f
                      ? 'bg-[#0F766E] text-[#FAF7F2] border-[#0F766E]'
                      : 'bg-[#FAF7F2] text-[#475569] border-[#E6E0D4] hover:border-[#CBD5E1]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="From date"
                className="px-3 py-1.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-lg text-xs text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              />
              <span className="text-xs text-[#64748B]">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="To date"
                className="px-3 py-1.5 bg-[#FAF7F2] border border-[#E6E0D4] rounded-lg text-xs text-[#0F172A] focus:outline-none focus:border-[#0F766E]"
              />
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F3EFE6] border border-[#E6E0D4] text-xs font-medium text-[#475569] hover:text-[#0F172A] transition-colors"
                >
                  <X size={12} />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-5 md:p-7 space-y-2.5">
          {filtered.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between py-3.5 px-4 bg-[#FAF7F2] rounded-xl border border-[#E6E0D4] hover:border-[#0F766E]/35 transition-colors group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    tx.type === 'income'
                      ? 'bg-[#ECFDF5]'
                      : 'bg-[#FFFFFF] border border-[#E6E0D4]'
                  }`}
                >
                  {tx.type === 'income' ? (
                    <ArrowUpCircle size={16} className="text-[#0F766E]" />
                  ) : (
                    <ArrowDownCircle size={16} className="text-[#475569]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-[#0F172A] font-semibold truncate">
                      {tx.description || tx.category}
                    </p>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-[#ECFDF5] text-[#0F766E]'
                          : 'bg-[#FFFFFF] border border-[#E6E0D4] text-[#475569]'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] truncate mt-0.5">
                    {tx.category} · {tx.method} · {formatDate(tx.date)}
                    {tx.memberId && memberNameById[tx.memberId]
                      ? ` · ${memberNameById[tx.memberId]}`
                      : ''}
                    {tx.type === 'expense' && tx.isShared ? ' · Shared' : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-3">
                <span
                  className={`text-sm font-bold mr-1 ${
                    tx.type === 'income' ? 'text-[#0F766E]' : 'text-[#0F172A]'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatMoney(tx.amount)}
                </span>
                <button
                  onClick={() => {
                    setEditingTx(tx);
                    setQuickAddOpen(true);
                  }}
                  className="p-1.5 rounded-lg opacity-80 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[#FFFFFF] text-[#475569] hover:text-[#0F766E] transition-all"
                  title="Edit transaction"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  onClick={() => deleteTransactionById(tx.id)}
                  className="p-1.5 rounded-lg opacity-80 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[#FEF2F2] text-[#64748B] hover:text-[#DC2626] transition-all"
                  title="Delete transaction"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <p className="text-sm text-[#64748B] text-center py-12">
              No transactions match your current filters.
            </p>
          )}
        </div>
      </div>

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setEditingTx(null);
        }}
        initialTransaction={editingTx}
      />
    </div>
  );
}
