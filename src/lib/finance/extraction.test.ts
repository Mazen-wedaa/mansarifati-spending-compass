import { describe, expect, it } from "vitest";
import { extractFromLines, maskReference, parseTransferText } from "./extraction";

describe("extractFromLines (Bankak receipt value column)", () => {
  it("receipt A", () => {
    const r = extractFromLines(["21556277714", "01-Dec-2026", "08:30:00", "1003 0765 9717 0001", "1003 0798 4505 0001", "محمد الحسن حسين", "ابوبكر حسين", "N/A", "N/A", "100,000.00"]);
    expect(r.amount).toBe(100000);
    expect(`${r.date} ${r.time}`).toBe("2026-12-01 08:30");
    expect(r.reference).toBe("21556277714");
    expect(r.recipient).toBe("محمد الحسن حسين ابوبكر حسين");
  });
  it("receipt B", () => {
    const r = extractFromLines(["21605504985", "29-Nov-2026 14:35:29", "1003 0765 9717 0001", "0273 0848 2537 0001", "سراج الدين محمد قسم", "الباري محمد", "N/A", "N/A", "1,200,000.00"]);
    expect(r.amount).toBe(1200000);
    expect(`${r.date} ${r.time}`).toBe("2026-11-29 14:35");
    expect(r.reference).toBe("21605504985");
    expect(r.recipient).toBe("سراج الدين محمد قسم الباري محمد");
  });
  it("normalizes Arabic-Indic digits", () => {
    expect(extractFromLines(["١٠٠,٠٠٠.٠٠"]).amount).toBe(100000);
  });
});

describe("parseTransferText", () => {
  it("works when label and value share a line", () => {
    const r = parseTransferText(
      "رقم العملية 21556277714\nالتاريخ و الزمن 01-Dec-2026 08:30:00\nمن حساب 1003 0765 9717 0001\nالى حساب 1003 0798 4505 0001\nإسم المرسل اليه محمد الحسن حسين\nابوبكر حسين\nرقم الموبايل N/A\nالتعليق N/A\nالمبلغ 100,000.00",
    );
    expect(r.amount).toBe(100000);
    expect(r.date).toBe("2026-12-01");
    expect(r.reference).toBe("21556277714");
    expect(r.recipient).toBe("محمد الحسن حسين ابوبكر حسين");
  });
  it("extracts from a free-form message", () => {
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

describe("maskReference", () => {
  it("keeps only the last 4 digits", () => {
    expect(maskReference("21556277714")).toBe("7714");
  });
});
