import type { RepeatFrequency } from '../types/domain';

export function nextOccurrence(
  from: Date | string,
  frequency: RepeatFrequency,
  customDays = 1,
): Date {
  const next = new Date(from);
  const day = next.getDate();

  if (frequency === 'daily') {
    next.setDate(day + 1);
  } else if (frequency === 'every-2-days') {
    next.setDate(day + 2);
  } else if (frequency === 'weekly') {
    next.setDate(day + 7);
  } else if (frequency === 'every-2-weeks') {
    next.setDate(day + 14);
  } else if (frequency === 'custom') {
    next.setDate(day + Math.max(1, Number(customDays || 1)));
  } else if (frequency === 'monthly') {
    const month = next.getMonth() + 1;
    next.setDate(1);
    next.setMonth(month);
    const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(day, lastDay));
  }

  return next;
}

export function advanceUntilFuture(
  scheduledAt: Date | string,
  frequency: RepeatFrequency,
  customDays = 1,
  referenceNow: Date = new Date(),
): Date {
  let nextDate = nextOccurrence(scheduledAt, frequency, customDays);
  while (nextDate.getTime() <= referenceNow.getTime()) {
    nextDate = nextOccurrence(nextDate, frequency, customDays);
  }
  return nextDate;
}

export function computeNextWateringDate(from: Date, wateringFrequencyDays: number): string {
  const days = Math.max(1, Number(wateringFrequencyDays) || 7);
  return new Date(from.getTime() + days * 86400000).toISOString();
}

export function startOfDay(date: Date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toLocalTimeString(date: Date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatDate(
  value: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
): string {
  if (!value) return 'Not set';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Not set';
  return new Intl.DateTimeFormat('en', options).format(d);
}

export function formatTime(value: string | Date | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(d);
}

export const REPEAT_LABELS: Record<RepeatFrequency, string> = {
  'no-repeat': 'Does not repeat',
  daily: 'Daily',
  'every-2-days': 'Every 2 days',
  weekly: 'Weekly',
  'every-2-weeks': 'Every 2 weeks',
  monthly: 'Monthly',
  custom: 'Custom interval',
};
