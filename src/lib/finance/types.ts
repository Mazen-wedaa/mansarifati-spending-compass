export type Language = "ar" | "en";
export type ThemePref = "light" | "dark" | "system";

export type PaymentMethod = "bankak" | "cash" | "ocash" | "card" | "other";
/** Where a transaction came from. Extraction sources are marked so the UI can label them. */
export type TxSource = "manual" | "receipt_image" | "transfer_text";
export type CategorySource = "comment" | "recipient_rule" | "suggestion" | "manual";

export type CategoryIconName =
  | "ShoppingBasket"
  | "Bus"
  | "Receipt"
  | "HeartPulse"
  | "GraduationCap"
  | "UtensilsCrossed"
  | "ShoppingBag"
  | "Users"
  | "CircleEllipsis"
  | "Fuel"
  | "Home"
  | "Smartphone"
  | "Gift"
  | "Coffee"
  | "Wrench"
  | "Plane";

/** Palette slot 1..8 mapped to --cat-N tokens. */
export type CategoryColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface Category {
  id: string;
  nameAr: string;
  nameEn: string;
  icon: CategoryIconName;
  color: CategoryColor;
  builtIn: boolean;
}

export interface Transaction {
  id: string;
  amount: number; // SDG
  title: string;
  date: string; // YYYY-MM-DD
  categoryId: string;
  paymentMethod: PaymentMethod;
  source: TxSource;
  notes?: string | undefined;
  reference?: string | undefined;
  categorySource?: CategorySource | undefined;
  appliedRuleId?: string | undefined;
  ocrConfidence?: number | undefined;
  fieldConfidence?:
    Partial<Record<"amount" | "recipient" | "comment" | "date", number>> | undefined;
  isDemo: boolean;
  createdAt: string;
}

export interface RecipientCategoryRule {
  id: string;
  normalizedRecipientName: string;
  displayRecipientName: string;
  categoryId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TransactionInput = Omit<Transaction, "id" | "createdAt" | "isDemo">;

export interface Settings {
  language: Language;
  theme: ThemePref;
  currency: "SDG";
  hideAmounts: boolean;
  demoMode: boolean;
}

export interface PersistedState {
  version: 2;
  transactions: Transaction[];
  categories: Category[];
  settings: Settings;
  recipientRules: RecipientCategoryRule[];
}

export const FALLBACK_CATEGORY_ID = "other";
