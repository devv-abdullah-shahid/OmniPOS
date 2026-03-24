import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'PKR',
  }).format(amount || 0);
}

export function formatDate(date) {
  if (!date) return 'N/A';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium'
  }).format(new Date(date));
}

export function normalizePhone(phone) {
  if (!phone) return "";
  // Strip all non-digits and leading zeros
  return phone.replace(/\D/g, "").replace(/^0+/, "");
}
