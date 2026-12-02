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
  '#E5E3DF',
  '#BDBBB6',
  '#969490',
  '#757470',
  '#5A5956',
  '#42413F',
  '#D0CECA',
  '#858380',
];

export function getCategoryColor(category, index = 0) {
  const colors = {
    Groceries: '#D8D6D2',
    Transport: '#8F8E8A',
    Utilities: '#B3B1AD',
    Entertainment: '#6E6D6A',
    Shopping: '#565552',
    Health: '#9E9C98',
    Education: '#464543',
    Food: '#C4C2BE',
    Salary: '#E5E3DF',
    Freelance: '#BDBBB6',
    Investment: '#9E9C98',
    Other: '#7C7B77',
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
