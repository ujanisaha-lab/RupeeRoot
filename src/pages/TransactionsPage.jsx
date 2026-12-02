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
      <div className="bg-[#1a1a1a]/85 backdrop-blur-sm rounded-3xl border border-[#2c2c2c] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 md:p-7 border-b border-[#2a2a2a] gap-3">
          <div>
            <h1
              className="text-xl md:text-2xl font-bold text-[#F5F3EF] tracking-wide"
              style={{
                fontFamily: "'Impact', 'Arial Black', sans-serif",
                letterSpacing: '0.05em',
              }}
            >
              TRANSACTIONS
            </h1>
            <p className="text-xs text-[#A5A5A5] mt-1">
              Search, filter, edit, or export your household ledger
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#161616] hover:bg-[#242424] border border-[#333] text-[#D0CECA] text-xs font-medium rounded-xl transition-all disabled:opacity-40"
            >
              <Download size={14} />
              Export CSV
            </button>
            <button
              onClick={() => {
                setEditingTx(null);
                setQuickAddOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a2a2a] hover:bg-[#363636] border border-[#444] text-[#F5F3EF] text-sm font-medium rounded-xl transition-all"
            >
              <Plus size={15} />
              Add New
            </button>
          </div>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-5 md:px-7 md:pt-5 md:pb-3">
          <div className="bg-[#141414] border border-[#262626] rounded-xl p-3.5">
            <p className="text-[10px] uppercase tracking-wider text-[#777]">
              Matching Entries
            </p>
            <p className="text-lg font-semibold text-[#F5F3EF] mt-0.5">
              {filtered.length}
            </p>
          </div>
          <div className="bg-[#141414] border border-[#262626] rounded-xl p-3.5">
            <p className="text-[10px] uppercase tracking-wider text-[#777]">
              Filtered Income
            </p>
            <p className="text-lg font-semibold text-[#E5E3DF] mt-0.5">
              +{formatMoney(filteredSummary.income)}
            </p>
          </div>
          <div className="bg-[#141414] border border-[#262626] rounded-xl p-3.5">
            <p className="text-[10px] uppercase tracking-wider text-[#777]">
              Filtered Expenses
            </p>
            <p className="text-lg font-semibold text-[#A5A5A5] mt-0.5">
              -{formatMoney(filteredSummary.expense)}
            </p>
          </div>
        </div>

        {/* Search, Type, Category, Date, Sort */}
        <div className="p-5 md:px-7 md:py-4 space-y-3 border-b border-[#262626]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search description, category, method..."
                className="w-full pl-9 pr-4 py-2 bg-[#121212] border border-[#2c2c2c] rounded-xl text-sm text-[#F5F3EF] placeholder-[#555] focus:outline-none focus:border-[#555]"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3.5 py-2 bg-[#121212] border border-[#2c2c2c] rounded-xl text-sm text-[#F5F3EF] focus:outline-none focus:border-[#555]"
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
                className="w-full px-3.5 py-2 bg-[#121212] border border-[#2c2c2c] rounded-xl text-sm text-[#F5F3EF] focus:outline-none focus:border-[#555]"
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
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition-all ${
                    typeFilter === f
                      ? 'bg-[#2e2e2e] text-[#F5F3EF] border border-[#555]'
                      : 'bg-[#141414] text-[#A5A5A5] border border-[#282828] hover:border-[#444]'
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
                className="px-3 py-1.5 bg-[#121212] border border-[#2c2c2c] rounded-lg text-xs text-[#D0CECA] focus:outline-none focus:border-[#555]"
              />
              <span className="text-xs text-[#666]">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="To date"
                className="px-3 py-1.5 bg-[#121212] border border-[#2c2c2c] rounded-lg text-xs text-[#D0CECA] focus:outline-none focus:border-[#555]"
              />
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#222] hover:bg-[#2e2e2e] text-xs text-[#A5A5A5] hover:text-[#F5F3EF] transition-colors"
                >
                  <X size={12} />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Transaction list */}
        <div className="p-5 md:p-7 space-y-2.5">
          {filtered.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between py-3.5 px-4 bg-[#171717] rounded-xl border border-[#282828] hover:border-[#3a3a3a] transition-colors group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    tx.type === 'income' ? 'bg-[#2b2b2b]' : 'bg-[#1f1f1f]'
                  }`}
                >
                  {tx.type === 'income' ? (
                    <ArrowUpCircle size={16} className="text-[#E5E3DF]" />
                  ) : (
                    <ArrowDownCircle size={16} className="text-[#888]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-[#F5F3EF] font-medium truncate">
                      {tx.description || tx.category}
                    </p>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-[#2a2a2a] text-[#F5F3EF]'
                          : 'bg-[#1f1f1f] text-[#999]'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </div>
                  <p className="text-xs text-[#777] truncate mt-0.5">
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
                  className={`text-sm font-semibold mr-1 ${
                    tx.type === 'income' ? 'text-[#F5F3EF]' : 'text-[#A5A5A5]'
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
                  className="p-1.5 rounded-lg opacity-70 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[#2a2a2a] transition-all"
                  title="Edit transaction"
                >
                  <Edit3 size={14} className="text-[#A5A5A5]" />
                </button>
                <button
                  onClick={() => deleteTransactionById(tx.id)}
                  className="p-1.5 rounded-lg opacity-70 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[#2a2a2a] transition-all"
                  title="Delete transaction"
                >
                  <Trash2 size={14} className="text-[#888] hover:text-[#D4A5A5]" />
                </button>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <p className="text-sm text-[#666] text-center py-12">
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
