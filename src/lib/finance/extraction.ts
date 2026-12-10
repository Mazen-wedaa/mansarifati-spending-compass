/**
 * Receipt extraction service boundary (fully on-device).
 *
 * - extractFromLines: value-shape extractor for the Bankak "تحويلات" receipt. Works on
 *   OCR value-column lines and on pasted text where label and value share a line.
 * - parseTransferText: pasted text -> extractFromLines (+ labelled fallbacks).
 * - extractFromImage: real OCR via ./ocr (tesseract.js in the browser), then extractFromLines.
 */

export interface ExtractionResult {
  amount?: number | undefined;
  recipient?: string | undefined;
  date?: string | undefined; // YYYY-MM-DD
  time?: string | undefined; // HH:mm
  reference?: string | undefined;
  comment?: string | undefined;
  fieldConfidence?:
    Partial<Record<"amount" | "recipient" | "comment" | "date", number>> | undefined;
  method: "text_heuristic" | "image_ocr";
  /** Fields that could not be detected and need manual input. */
  missing: Array<"amount" | "recipient" | "date" | "reference">;
}

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
export function normalizeDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/[٬،]/g, ",");
}

/** Only the last 4 digits of a reference are ever persisted from a receipt. */
export function maskReference(ref: string | undefined): string | undefined {
  const digits = (ref ?? "").replace(/\s/g, "");
  return digits ? digits.slice(-4) : undefined;
}

const LABELS = [
  "رقم العملية",
  "التاريخ و الزمن",
  "التاريخ والزمن",
  "من حساب",
  "الى حساب",
  "إلى حساب",
  "إسم المرسل اليه",
  "اسم المرسل اليه",
  "إسم المرسل إليه",
  "اسم المرسل إليه",
  "رقم الموبايل",
  "التعليق",
  "المبلغ",
];
const NAME_LABEL = /^(?:إ|ا)سم المرسل (?:اليه|إليه)/;
const TO_LABEL = /^(?:الى|إلى) حساب/;

function stripLabel(line: string): { label?: string; value: string } {
  const l = line.trim();
  for (const lab of LABELS) {
    const i = l.indexOf(lab);
    if (i >= 0) {
      const value = (l.slice(0, i) + " " + l.slice(i + lab.length))
        .replace(/^[\s:：\-]+|[\s:：\-]+$/g, "")
        .trim();
      return { label: lab, value };
    }
  }
  return { value: l };
}

const AMOUNT_RE = /(\d{1,3}(?:,\d{3})+|\d+)\.\d{2}/g;
const ACCOUNT_RE = /\b\d{4}\s\d{4}\s\d{4}\s\d{4}\b/;
const MONTHS: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

function isNA(s: string) {
  return /^n\s*\/?\s*a$/i.test(s.trim());
}

export function extractFromLines(
  rawLines: string[],
  method: ExtractionResult["method"] = "text_heuristic",
): ExtractionResult {
  const parsed = rawLines
    .map((l) => stripLabel(normalizeDigits(l)))
    .filter((p) => p.value || p.label);
  const values = parsed.map((p) => p.value);
  const all = values.join("\n");

  // amount: last money-shaped value
  let amount: number | undefined;
  for (const m of all.matchAll(AMOUNT_RE)) {
    const n = Number(m[0].replace(/,/g, ""));
    if (Number.isFinite(n) && n > 0) amount = n;
  }

  // date + time
  let date: string | undefined;
  let time: string | undefined;
  const dm = all.match(/(\d{1,2})-([A-Za-z]{3})-(\d{4})/);
  if (dm) {
    const mon = MONTHS[dm[2]!.toLowerCase()];
    if (mon) date = `${dm[3]}-${mon}-${dm[1]!.padStart(2, "0")}`;
    const after = all.slice((dm.index ?? 0) + dm[0].length);
    const tm = after.match(/(\d{1,2}):(\d{2})(?::\d{2})?/);
    if (tm) time = `${tm[1]!.padStart(2, "0")}:${tm[2]}`;
  }

  // reference: labelled first, else first standalone 9-13 digit number
  let reference: string | undefined;
  const labelled = parsed.find((p) => p.label === "رقم العملية")?.value.match(/\d{6,}/);
  if (labelled) reference = labelled[0];
  if (!reference) {
    for (const v of values) {
      const m = v.match(/^\D*?(?<!\d)(\d{9,13})(?!\d)/);
      if (m && !ACCOUNT_RE.test(v) && !AMOUNT_RE.test(v)) {
        reference = m[1];
        break;
      }
      AMOUNT_RE.lastIndex = 0;
    }
  }
  AMOUNT_RE.lastIndex = 0;

  // recipient: lines after the "to" account (last account line) until N/A, number or label
  let recipient: string | undefined;
  const nameLine = parsed.findIndex((p) => p.label && NAME_LABEL.test(p.label));
  let start = -1;
  if (nameLine >= 0) start = nameLine;
  else {
    const toIdx = parsed.findIndex((p) => p.label && TO_LABEL.test(p.label));
    const accIdx =
      toIdx >= 0 ? toIdx : values.reduce((acc, v, i) => (ACCOUNT_RE.test(v) ? i : acc), -1);
    if (accIdx >= 0) start = accIdx + 1;
  }
  if (start >= 0) {
    const parts: string[] = [];
    for (let i = start; i < parsed.length && parts.length < 2; i++) {
      const p = parsed[i]!;
      if (i > start && p.label) break;
      const v = p.value.trim();
      if (!v) {
        if (i === start) continue;
        break;
      }
      if (isNA(v) || /\d/.test(v)) break;
      parts.push(v);
    }
    recipient = parts.join(" ").replace(/\s+/g, " ").trim() || undefined;
  }

  const comment = parsed.find((p) => p.label === "التعليق")?.value.trim() || undefined;
  const fieldConfidence = {
    ...(amount !== undefined ? { amount: 0.95 } : {}),
    ...(recipient !== undefined ? { recipient: 0.78 } : {}),
    ...(comment !== undefined ? { comment: 0.82 } : {}),
    ...(date !== undefined ? { date: 0.92 } : {}),
  };
  const result: ExtractionResult = {
    amount,
    recipient,
    date,
    time,
    reference,
    comment,
    fieldConfidence,
    method,
    missing: [],
  };
  (["amount", "recipient", "date", "reference"] as const).forEach((k) => {
    if (result[k] === undefined) result.missing.push(k);
  });
  return result;
}

export function parseTransferText(input: string): ExtractionResult {
  const text = normalizeDigits(input);
  const r = extractFromLines(text.split(/\r?\n/));

  // Fallbacks for free-form SMS-style messages
  if (r.amount === undefined) {
    const m =
      text.match(/(?:مبلغ|المبلغ|amount)\s*[:\-]?\s*(?:SDG|ج\.?\s?س\.?)?\s*([\d,]+(?:\.\d+)?)/i) ??
      text.match(/([\d,]+(?:\.\d+)?)\s*(?:SDG|ج\.?\s?س|جنيه)/i);
    const n = m ? Number(m[1]!.replace(/,/g, "")) : NaN;
    if (Number.isFinite(n) && n > 0) r.amount = n;
  }
  if (r.recipient === undefined) {
    const m = text.match(/(?:إلى|الى|للمستفيد|المستفيد|to)\s*[:\-]?\s*([^\n\d:،,.]{2,40})/i);
    r.recipient = m?.[1]?.trim().replace(/\s+/g, " ") || undefined;
  }
  if (r.comment === undefined) {
    const m = text.match(
      /(?:التعليق|تعليق|comment|description|ملاحظات?)\s*[:：\-]?\s*([^\n]{2,100})/i,
    );
    r.comment = m?.[1]?.trim().replace(/\s+/g, " ") || undefined;
  }
  if (r.date === undefined) {
    const iso = text.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    const dmy = text.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
    let d: string | undefined;
    if (iso) d = `${iso[1]}-${iso[2]!.padStart(2, "0")}-${iso[3]!.padStart(2, "0")}`;
    else if (dmy)
      d = `${dmy[3]!.length === 2 ? `20${dmy[3]}` : dmy[3]}-${dmy[2]!.padStart(2, "0")}-${dmy[1]!.padStart(2, "0")}`;
    if (d && !Number.isNaN(Date.parse(d))) r.date = d;
  }
  if (r.reference === undefined) {
    const m = text.match(
      /(?:رقم المرجع|المرجع|رقم المعاملة|ref(?:erence)?|transaction id|trx)\s*(?:no\.?)?\s*[:#\-]?\s*([A-Z0-9\-]{4,})/i,
    );
    r.reference = m?.[1];
  }
  r.missing = (["amount", "recipient", "date", "reference"] as const).filter(
    (k) => r[k] === undefined,
  );
  r.fieldConfidence = {
    ...(r.amount !== undefined ? { amount: r.fieldConfidence?.amount ?? 0.72 } : {}),
    ...(r.recipient !== undefined ? { recipient: r.fieldConfidence?.recipient ?? 0.65 } : {}),
    ...(r.comment !== undefined ? { comment: r.fieldConfidence?.comment ?? 0.7 } : {}),
    ...(r.date !== undefined ? { date: r.fieldConfidence?.date ?? 0.7 } : {}),
  };
  return r;
}

/** Real on-device OCR. Browser only; tesseract is loaded lazily. */
export async function extractFromImage(
  file: File,
  onProgress?: (p: number) => void,
): Promise<ExtractionResult> {
  const { ocrReceiptLines } = await import("./ocr");
  const lines = await ocrReceiptLines(file, onProgress);
  return extractFromLines(lines, "image_ocr");
}
