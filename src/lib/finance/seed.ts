import { format, subDays } from "date-fns";
import type { Category, PaymentMethod, Settings, Transaction } from "./types";

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "groceries", nameAr: "بقالة وتموين", nameEn: "Groceries", icon: "ShoppingBasket", color: 1, builtIn: true },
  { id: "transport", nameAr: "مواصلات", nameEn: "Transport", icon: "Bus", color: 4, builtIn: true },
  { id: "bills", nameAr: "فواتير", nameEn: "Bills", icon: "Receipt", color: 2, builtIn: true },
  { id: "health", nameAr: "صحة", nameEn: "Health", icon: "HeartPulse", color: 7, builtIn: true },
  { id: "education", nameAr: "تعليم", nameEn: "Education", icon: "GraduationCap", color: 5, builtIn: true },
  { id: "food", nameAr: "مطاعم وأكل", nameEn: "Food & dining", icon: "UtensilsCrossed", color: 3, builtIn: true },
  { id: "shopping", nameAr: "تسوق", nameEn: "Shopping", icon: "ShoppingBag", color: 6, builtIn: true },
  { id: "family", nameAr: "الأسرة", nameEn: "Family", icon: "Users", color: 2, builtIn: true },
  { id: "other", nameAr: "أخرى", nameEn: "Other", icon: "CircleEllipsis", color: 8, builtIn: true },
];

export const DEFAULT_SETTINGS: Settings = {
  language: "ar",
  theme: "light",
  currency: "SDG",
  hideAmounts: false,
  demoMode: true,
};

interface Template {
  title: string;
  categoryId: string;
  min: number;
  max: number;
  methods: PaymentMethod[];
  weight: number;
}

const TEMPLATES: Template[] = [
  { title: "سوبرماركت الواحة - الخرطوم 2", categoryId: "groceries", min: 12000, max: 48000, methods: ["bankak", "cash"], weight: 5 },
  { title: "بقالة الحي", categoryId: "groceries", min: 3000, max: 12000, methods: ["cash", "bankak"], weight: 6 },
  { title: "سوق أم درمان", categoryId: "groceries", min: 8000, max: 30000, methods: ["cash"], weight: 3 },
  { title: "ترحال - مشوار", categoryId: "transport", min: 3500, max: 14000, methods: ["bankak", "cash"], weight: 6 },
  { title: "مواصلات عامة", categoryId: "transport", min: 1000, max: 3000, methods: ["cash"], weight: 5 },
  { title: "وقود - محطة النيل", categoryId: "transport", min: 15000, max: 40000, methods: ["bankak"], weight: 2 },
  { title: "كهرباء - شراء رصيد", categoryId: "bills", min: 10000, max: 35000, methods: ["bankak"], weight: 2 },
  { title: "زين - شحن رصيد", categoryId: "bills", min: 2000, max: 10000, methods: ["bankak"], weight: 3 },
  { title: "سوداني - باقة إنترنت", categoryId: "bills", min: 5000, max: 15000, methods: ["bankak"], weight: 2 },
  { title: "صيدلية الشفاء", categoryId: "health", min: 4000, max: 25000, methods: ["bankak", "cash"], weight: 2 },
  { title: "مركز الرازي الطبي", categoryId: "health", min: 15000, max: 45000, methods: ["bankak"], weight: 1 },
  { title: "رسوم مدرسة - قسط", categoryId: "education", min: 60000, max: 120000, methods: ["bankak"], weight: 1 },
  { title: "مكتبة الجامعة", categoryId: "education", min: 3000, max: 12000, methods: ["cash"], weight: 1 },
  { title: "مطعم أوزون", categoryId: "food", min: 8000, max: 28000, methods: ["bankak", "card"], weight: 3 },
  { title: "فول وطعمية - كافتيريا", categoryId: "food", min: 2000, max: 6000, methods: ["cash"], weight: 5 },
  { title: "قهوة الجبنة", categoryId: "food", min: 1500, max: 4000, methods: ["cash"], weight: 4 },
  { title: "عفراء مول", categoryId: "shopping", min: 15000, max: 70000, methods: ["bankak", "card"], weight: 2 },
  { title: "سوق ليبيا - ملابس", categoryId: "shopping", min: 10000, max: 40000, methods: ["cash"], weight: 1 },
  { title: "تحويل للوالدة", categoryId: "family", min: 30000, max: 80000, methods: ["bankak"], weight: 2 },
  { title: "مساهمة مناسبة عائلية", categoryId: "family", min: 10000, max: 50000, methods: ["bankak", "cash"], weight: 1 },
  { title: "صيانة موبايل", categoryId: "other", min: 5000, max: 25000, methods: ["cash"], weight: 1 },
];

/** Small deterministic PRNG so demo data is stable across reloads. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDemoTransactions(today: Date = new Date(), days = 120): Transaction[] {
  const rand = mulberry32(20261023);
  const pool = TEMPLATES.flatMap((t) => Array.from({ length: t.weight }, () => t));
  const out: Transaction[] = [];
  for (let d = 0; d < days; d++) {
    const count = rand() < 0.35 ? 0 : rand() < 0.7 ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const tpl = pool[Math.floor(rand() * pool.length)]!;
      const raw = tpl.min + rand() * (tpl.max - tpl.min);
      const amount = Math.round(raw / 500) * 500;
      const method = tpl.methods[Math.floor(rand() * tpl.methods.length)]!;
      const date = format(subDays(today, d), "yyyy-MM-dd");
      out.push({
        id: `demo-${d}-${i}`,
        amount,
        title: tpl.title,
        date,
        categoryId: tpl.categoryId,
        paymentMethod: method,
        source: method === "bankak" && rand() < 0.4 ? "receipt_image" : "manual",
        reference: method === "bankak" ? `BK${Math.floor(10000000 + rand() * 89999999)}` : undefined,
        isDemo: true,
        createdAt: `${date}T12:00:00.000Z`,
      });
    }
  }
  return out;
}
