import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  const formatted = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(amount))
  return `${amount < 0 ? '-' : ''}Rs. ${formatted}`
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatDateInput(date: string | Date): string {
  const d = new Date(date)
  return d.toISOString().split('T')[0]
}

export function getMonthYear(date: string | Date): string {
  return new Intl.DateTimeFormat('en-PK', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(date))
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

export const EXPENSE_CATEGORIES = [
  { value: 'seed', label: 'Seed' },
  { value: 'fertilizer', label: 'Fertilizer' },
  { value: 'pesticide', label: 'Pesticide' },
  { value: 'labor', label: 'Labor' },
  { value: 'machinery', label: 'Machinery' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'transport', label: 'Transport' },
  { value: 'advance', label: 'Cash Advance' },
  { value: 'other', label: 'Other' },
] as const

export const CROP_TYPES = [
  'Wheat', 'Rice', 'Cotton', 'Sugarcane', 'Maize', 'Soybean',
  'Groundnut', 'Pulses', 'Vegetables', 'Fruits', 'Other'
]

// Pakistani crop seasons
export const SEASON_TYPES = [
  { value: 'rabi', label: 'Rabi (Winter)', months: 'Oct – Apr', color: 'blue' },
  { value: 'kharif', label: 'Kharif (Summer)', months: 'Apr – Oct', color: 'green' },
  { value: 'zaid', label: 'Zaid (Spring)', months: 'Mar – Jun', color: 'amber' },
]

export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number]['value']
