import { CategoryType } from '@/types';

export const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
  THB: '฿',
  SGD: 'S$',
  AUD: 'A$',
  CAD: 'C$',
  JPY: '¥',
};

export function formatCurrency(amount: number, currencyCode: string = 'INR'): string {
  const symbol = CURRENCY_SYMBOLS[currencyCode] || `${currencyCode} `;
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Math.abs(amount));

  return `${amount < 0 ? '-' : ''}${symbol}${formatted}`;
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatTime(dateString?: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export const CATEGORY_CONFIG: Record<
  CategoryType,
  { label: string; icon: string; bgClass: string; textClass: string; hex: string }
> = {
  food: {
    label: 'Food & Drinks',
    icon: '🍕',
    bgClass: 'bg-amber-100 text-amber-800 border-amber-200',
    textClass: 'text-amber-700',
    hex: '#F59E0B',
  },
  stay: {
    label: 'Stay & Hotels',
    icon: '🏨',
    bgClass: 'bg-teal-100 text-teal-800 border-teal-200',
    textClass: 'text-teal-700',
    hex: '#2EC4B6',
  },
  transport: {
    label: 'Transport & Fuel',
    icon: '🚗',
    bgClass: 'bg-blue-100 text-blue-800 border-blue-200',
    textClass: 'text-blue-700',
    hex: '#1B4965',
  },
  activities: {
    label: 'Activities & Fun',
    icon: '🏄‍♂️',
    bgClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    textClass: 'text-emerald-700',
    hex: '#4FB8A6',
  },
  shopping: {
    label: 'Shopping',
    icon: '🛍️',
    bgClass: 'bg-purple-100 text-purple-800 border-purple-200',
    textClass: 'text-purple-700',
    hex: '#8B5CF6',
  },
  other: {
    label: 'Other',
    icon: '📦',
    bgClass: 'bg-gray-100 text-gray-800 border-gray-200',
    textClass: 'text-gray-700',
    hex: '#6B7280',
  },
};
