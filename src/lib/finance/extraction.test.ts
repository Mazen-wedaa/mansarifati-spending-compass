import { describe, expect, it } from "vitest";
import { parseTransferText } from "./extraction";

describe("parseTransferText", () => {
  it("extracts amount, recipient, date and reference from a Bankak message", () => {
    const r = parseTransferText("تم تحويل مبلغ 25,000.00 SDG\nإلى: سوبرماركت الواحة\nبتاريخ 21/10/2026\nرقم العملية: 20261021887341");
    expect(r.amount).toBe(25000);
    expect(r.recipient).toBe("سوبرماركت الواحة");
    expect(r.date).toBe("2026-10-21");
    expect(r.reference).toBe("20261021887341");
  });
  it("reads Arabic-Indic digits", () => {
    expect(parseTransferText("مبلغ ١٥٠٠٠ ج.س").amount).toBe(15000);
  });
});
