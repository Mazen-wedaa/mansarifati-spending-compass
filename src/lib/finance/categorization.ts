import type { Category, CategorySource, RecipientCategoryRule } from "./types";

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

/** Conservative normalization for Arabic OCR matching; it never performs fuzzy matching by itself. */
export function normalizeRecipientName(value: string): string {
  return value
    .normalize("NFKC")
    .replace(DIACRITICS, "")
    .replace(/[ـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .replace(/[ى]/g, "ي")
    .replace(/[ة]/g, "ه")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const COMMENT_RULES: Array<[string[], string]> = [
  [["دواء", "صيدليه", "مستشفى", "كشف", "علاج", "pharmacy", "doctor", "hospital"], "health"],
  [["مواصلات", "ترحال", "تاكسي", "وقود", "بنزين", "transport", "fuel", "taxi"], "transport"],
  [
    [
      "كهرباء",
      "مياه",
      "ايجار",
      "فاتوره",
      "انترنت",
      "شحن",
      "electricity",
      "rent",
      "internet",
      "bill",
    ],
    "bills",
  ],
  [["مدرسه", "جامعة", "جامعه", "رسوم", "كتاب", "school", "tuition", "education"], "education"],
  [["مطعم", "غداء", "عشاء", "فطور", "قهوه", "اكل", "restaurant", "food", "coffee"], "food"],
  [["سوبرماركت", "بقاله", "مقاضي", "مواد غذائيه", "groceries", "market"], "groceries"],
  [["ملابس", "شراء", "تسوق", "مول", "shopping", "clothes"], "shopping"],
  [["الوالده", "الوالدين", "الاسره", "عائله", "family", "mother", "father"], "family"],
];

function findCategory(text: string, categories: Category[]): string | undefined {
  const normalized = normalizeRecipientName(text);
  const hit = COMMENT_RULES.find(([terms]) =>
    terms.some((term) => normalized.includes(normalizeRecipientName(term))),
  );
  return hit && categories.some((c) => c.id === hit[1]) ? hit[1] : undefined;
}

export interface CategoryDecision {
  categoryId?: string;
  source?: CategorySource;
  appliedRuleId?: string;
  confidence?: number;
}

export function decideCategory(
  input: { recipient?: string | undefined; comment?: string | undefined },
  rules: RecipientCategoryRule[],
  categories: Category[],
): CategoryDecision {
  const fromComment = input.comment?.trim() ? findCategory(input.comment, categories) : undefined;
  if (fromComment) return { categoryId: fromComment, source: "comment", confidence: 0.9 };

  const normalized = input.recipient ? normalizeRecipientName(input.recipient) : "";
  if (normalized) {
    const exact = rules.filter((r) => r.isActive && r.normalizedRecipientName === normalized);
    const distinct = new Set(exact.map((r) => r.categoryId));
    const winner = exact[0];
    if (
      winner &&
      exact.length === 1 &&
      distinct.size === 1 &&
      categories.some((c) => c.id === winner.categoryId)
    ) {
      return {
        categoryId: winner.categoryId,
        source: "recipient_rule",
        appliedRuleId: winner.id,
        confidence: 0.98,
      };
    }
  }

  const fromRecipient = input.recipient?.trim()
    ? findCategory(input.recipient, categories)
    : undefined;
  return fromRecipient ? { categoryId: fromRecipient, source: "suggestion", confidence: 0.65 } : {};
}

export function createRecipientRule(
  displayRecipientName: string,
  categoryId: string,
): RecipientCategoryRule {
  const now = new Date().toISOString();
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
    normalizedRecipientName: normalizeRecipientName(displayRecipientName),
    displayRecipientName: displayRecipientName.trim(),
    categoryId,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
}
