export const CURRENCY_CONFIG = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian Rupee (₹)' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US Dollar ($)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'Euro (€)' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'British Pound (£)' },
};

export function formatCurrency(amount, currencyCode = 'INR') {
  const cfg = CURRENCY_CONFIG[currencyCode] || CURRENCY_CONFIG.INR;
  const num = Number(amount) || 0;
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getCurrentMonth() {
  return new Date()
    .toLocaleString('en-US', { month: 'short' })
    .toUpperCase();
}

const CATEGORY_SHADES = [
  '#0F766E',
  '#0F172A',
  '#059669',
  '#334155',
  '#14B8A6',
  '#D97706',
  '#475569',
  '#0D9488',
];

export function getCategoryColor(category, index = 0) {
  const colors = {
    Groceries: '#0F766E',
    Transport: '#0F172A',
    Utilities: '#0D9488',
    Entertainment: '#D97706',
    Shopping: '#334155',
    Health: '#059669',
    Education: '#1E293B',
    Food: '#14B8A6',
    Salary: '#059669',
    Freelance: '#0F766E',
    Investment: '#0F172A',
    Other: '#64748B',
  };
  return colors[category] || CATEGORY_SHADES[index % CATEGORY_SHADES.length];
}

export const EXPENSE_CATEGORIES = [
  'Groceries',
  'Transport',
  'Utilities',
  'Entertainment',
  'Shopping',
  'Health',
  'Education',
  'Food',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investment',
  'Gift',
  'Other',
];

export const PAYMENT_METHODS = ['UPI', 'Cash'];
