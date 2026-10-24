/**
 * Receipt extraction service boundary.
 *
 * - parseTransferText: real, on-device heuristic parsing of pasted Bankak transfer messages.
 * - extractFromImage: DEMO ONLY. No OCR engine is integrated; it returns placeholder values
 *   that the user must review. Swap this function for a real OCR provider later.
 */
import { format } from "date-fns";

export interface ExtractionResult {
  amount?: number | undefined;
  recipient?: string | undefined;
  date?: string | undefined; // YYYY-MM-DD
  reference?: string | undefined;
  method: "text_heuristic" | "image_mock";
  /** Fields that could not be detected and need manual input. */
  missing: Array<"amount" | "recipient" | "date" | "reference">;
}

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export function normalizeDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/[٬،]/g, ",");
}

function parseNumber(raw: string): number | undefined {
  const n = Number(raw.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function parseTransferText(input: string): ExtractionResult {
  const text = normalizeDigits(input);

  const amountMatch =
    text.match(/(?:مبلغ|المبلغ|amount)\s*[:\-]?\s*(?:SDG|ج\.?\s?س\.?)?\s*([\d,]+(?:\.\d+)?)/i) ??
    text.match(/([\d,]+(?:\.\d+)?)\s*(?:SDG|ج\.?\s?س|جنيه)/i) ??
    text.match(/(?:SDG|ج\.?\s?س\.?)\s*([\d,]+(?:\.\d+)?)/i);
  const amount = amountMatch ? parseNumber(amountMatch[1]!) : undefined;

  const recipientMatch = text.match(
    /(?:إلى|الى|للمستفيد|المستفيد|اسم المستفيد|to)\s*(?:حساب)?\s*[:\-]?\s*([^\n\d:،,.]{2,40})/i,
  );
  const recipient = recipientMatch?.[1]?.trim().replace(/\s+/g, " ") || undefined;

  let date: string | undefined;
  const iso = text.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  const dmy = text.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (iso) {
    date = `${iso[1]}-${iso[2]!.padStart(2, "0")}-${iso[3]!.padStart(2, "0")}`;
  } else if (dmy) {
    const y = dmy[3]!.length === 2 ? `20${dmy[3]!}` : dmy[3]!;
    date = `${y}-${dmy[2]!.padStart(2, "0")}-${dmy[1]!.padStart(2, "0")}`;
  }
  if (date && Number.isNaN(Date.parse(date))) date = undefined;

  const refMatch = text.match(
    /(?:رقم العملية|رقم المرجع|المرجع|رقم المعاملة|ref(?:erence)?|transaction id|trx)\s*(?:no\.?)?\s*[:#\-]?\s*([A-Z0-9\-]{4,})/i,
  );
  const reference = refMatch?.[1];

  const result: ExtractionResult = { amount, recipient, date, reference, method: "text_heuristic", missing: [] };
  (["amount", "recipient", "date", "reference"] as const).forEach((k) => {
    if (result[k] === undefined) result.missing.push(k);
  });
  return result;
}

/** DEMO: simulates an OCR pass. Values are placeholders derived from the file, not its content. */
export async function extractFromImage(file: File): Promise<ExtractionResult> {
  await new Promise((r) => setTimeout(r, 1100));
  const pseudo = 5000 + ((file.size % 90) + 1) * 500;
  return {
    amount: pseudo,
    recipient: undefined,
    date: format(new Date(), "yyyy-MM-dd"),
    reference: undefined,
    method: "image_mock",
    missing: ["recipient", "reference"],
  };
}
