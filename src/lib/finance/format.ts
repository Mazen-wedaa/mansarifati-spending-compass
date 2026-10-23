import { format, parseISO } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import type { Language, PaymentMethod } from "./types";

export function formatAmount(value: number, lang: Language, hidden = false): string {
  if (hidden) return "••••";
  const n = new Intl.NumberFormat(lang === "ar" ? "ar-SD-u-nu-latn" : "en-US", {
    maximumFractionDigits: 0,
  }).format(value);
  return lang === "ar" ? `${n} ج.س` : `SDG ${n}`;
}

export function formatCompact(value: number, lang: Language): string {
  return new Intl.NumberFormat(lang === "ar" ? "ar-SD-u-nu-latn" : "en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatDate(iso: string, lang: Language, pattern = "d MMMM yyyy"): string {
  return format(parseISO(iso), pattern, { locale: lang === "ar" ? ar : enUS });
}

export const PAYMENT_LABELS: Record<PaymentMethod, { ar: string; en: string }> = {
  bankak: { ar: "بنكك", en: "Bankak" },
  cash: { ar: "نقداً", en: "Cash" },
  ocash: { ar: "أوكاش", en: "O-Cash" },
  card: { ar: "بطاقة", en: "Card" },
  other: { ar: "أخرى", en: "Other" },
};

export const PAYMENT_METHODS: PaymentMethod[] = ["bankak", "cash", "ocash", "card", "other"];
