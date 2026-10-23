import {
  eachDayOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  subMonths,
  differenceInCalendarDays,
} from "date-fns";
import type { Transaction } from "./types";

export interface DateRange {
  from: string; // YYYY-MM-DD inclusive
  to: string; // YYYY-MM-DD inclusive
}

export const toKey = (d: Date) => format(d, "yyyy-MM-dd");

export function inRange(tx: Transaction, range: DateRange): boolean {
  return tx.date >= range.from && tx.date <= range.to;
}

export function monthRange(ref: Date): DateRange {
  return { from: toKey(startOfMonth(ref)), to: toKey(endOfMonth(ref)) };
}

export function sum(txs: Transaction[]): number {
  return txs.reduce((s, t) => s + t.amount, 0);
}

export function totalInRange(txs: Transaction[], range: DateRange): number {
  return sum(txs.filter((t) => inRange(t, range)));
}

/** Percentage change from previous to current; null when previous is 0. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export interface CategoryTotal {
  categoryId: string;
  total: number;
  count: number;
  share: number; // 0..1
}

export function totalsByCategory(txs: Transaction[]): CategoryTotal[] {
  const map = new Map<string, { total: number; count: number }>();
  for (const t of txs) {
    const cur = map.get(t.categoryId) ?? { total: 0, count: 0 };
    cur.total += t.amount;
    cur.count += 1;
    map.set(t.categoryId, cur);
  }
  const grand = sum(txs) || 1;
  return [...map.entries()]
    .map(([categoryId, v]) => ({ categoryId, ...v, share: v.total / grand }))
    .sort((a, b) => b.total - a.total);
}

export function dailySeries(txs: Transaction[], range: DateRange): { date: string; total: number }[] {
  const days = eachDayOfInterval({ start: parseISO(range.from), end: parseISO(range.to) });
  const map = new Map<string, number>();
  for (const t of txs) if (inRange(t, range)) map.set(t.date, (map.get(t.date) ?? 0) + t.amount);
  return days.map((d) => ({ date: toKey(d), total: map.get(toKey(d)) ?? 0 }));
}

export function monthlySeries(txs: Transaction[], ref: Date, months = 6): { month: string; total: number }[] {
  return Array.from({ length: months }, (_, i) => {
    const m = subMonths(ref, months - 1 - i);
    return { month: format(m, "yyyy-MM"), total: totalInRange(txs, monthRange(m)) };
  });
}

export function averagePerDay(total: number, range: DateRange): number {
  const days = differenceInCalendarDays(parseISO(range.to), parseISO(range.from)) + 1;
  return days > 0 ? total / days : 0;
}
