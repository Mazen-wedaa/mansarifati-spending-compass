import { describe, expect, it } from "vitest";
import { createRecipientRule, decideCategory, normalizeRecipientName } from "./categorization";
import { DEFAULT_CATEGORIES } from "./seed";

describe("recipient categorization", () => {
  it("normalizes common Arabic OCR variants", () => {
    expect(normalizeRecipientName("إبراهيم  ـ أحمد")).toBe("ابراهيم احمد");
    expect(normalizeRecipientName("صيدليّة النور")).toBe("صيدليه النور");
  });

  it("gives an explicit comment priority over a saved recipient rule", () => {
    const rule = createRecipientRule("شركة النور", "shopping");
    expect(
      decideCategory({ recipient: "شركة النور", comment: "شراء دواء" }, [rule], DEFAULT_CATEGORIES),
    ).toMatchObject({ categoryId: "health", source: "comment" });
  });

  it("uses one exact active recipient rule", () => {
    const rule = createRecipientRule("شركة النور", "bills");
    expect(
      decideCategory({ recipient: "شَرِكَة النور" }, [rule], DEFAULT_CATEGORIES),
    ).toMatchObject({ categoryId: "bills", source: "recipient_rule", appliedRuleId: rule.id });
  });

  it("does not choose when an exact recipient has conflicting active rules", () => {
    const first = createRecipientRule("النور", "food");
    const second = { ...createRecipientRule("النور", "bills"), id: "second" };
    expect(decideCategory({ recipient: "النور" }, [first, second], DEFAULT_CATEGORIES)).toEqual({});
  });

  it("falls back to a cautious suggestion from the recipient", () => {
    expect(decideCategory({ recipient: "صيدلية الشفاء" }, [], DEFAULT_CATEGORIES)).toMatchObject({
      categoryId: "health",
      source: "suggestion",
    });
  });

  it("leaves ambiguous or missing data uncategorized", () => {
    expect(
      decideCategory({ recipient: "اسم غير واضح", comment: "تحويل" }, [], DEFAULT_CATEGORIES),
    ).toEqual({});
    expect(decideCategory({}, [], DEFAULT_CATEGORIES)).toEqual({});
  });
});
