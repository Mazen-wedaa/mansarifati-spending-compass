import { useEffect, useRef, useState, type DragEvent } from "react";
import { AlertTriangle, FileText, ImageUp, Loader2, ScanLine, Sparkles } from "lucide-react";
import { extractFromImage, parseTransferText, type ExtractionResult } from "@/lib/finance/extraction";
import { useApp } from "@/store/app-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const SAMPLE = `بنك الخرطوم - بنكك
تم تحويل مبلغ 25,000.00 SDG
إلى: سوبرماركت الواحة
بتاريخ 21/10/2026
رقم العملية: 20261021887341`;

export function ReceiptImport({
  onExtracted,
  initialFile,
}: {
  onExtracted: (r: ExtractionResult, preview?: string) => void;
  initialFile?: File | undefined;
}) {
  const { t } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(t("الملف يجب أن يكون صورة (PNG أو JPG).", "File must be an image (PNG or JPG)."));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError(t("حجم الصورة أكبر من 10 ميجابايت.", "Image is larger than 10 MB."));
      return;
    }
    setError(null);
    setBusy(true);
    setProgress(0);
    const preview = URL.createObjectURL(file);
    try {
      const r = await extractFromImage(file, (p) => setProgress(p));
      onExtracted(r, preview);
    } catch {
      URL.revokeObjectURL(preview);
      setError(t("تعذّرت قراءة الصورة. جرّب مرة أخرى.", "Couldn't read the image. Try again."));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (initialFile) void handleFile(initialFile);
    // A new File object represents a new share event.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    void handleFile(e.dataTransfer.files[0]);
  };

  const parseText = () => {
    if (!text.trim()) {
      setError(t("الصق نص رسالة التحويل أولاً.", "Paste the transfer message first."));
      return;
    }
    setError(null);
    onExtracted(parseTransferText(text));
  };

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
          drag ? "border-primary bg-primary-soft" : "border-input bg-muted/40",
        )}
      >
        {busy ? (
          <>
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm font-medium">{t("جاري قراءة الإيصال على جهازك…", "Reading receipt on your device…")}</p>
            <div className="h-2 w-full max-w-60 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <p className="tabular text-xs text-muted-foreground">{Math.round(progress * 100)}%</p>
          </>
        ) : (
          <>
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <ImageUp className="size-6" />
            </span>
            <div>
              <p className="text-sm font-semibold">{t("صورة إيصال بنكك", "Bankak receipt image")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t("اسحب الصورة هنا أو اخترها من جهازك", "Drag an image here or choose from your device")}</p>
            </div>
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => fileRef.current?.click()}>
              <ScanLine className="size-4" />
              {t("اختيار صورة", "Choose image")}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label={t("اختيار صورة الإيصال", "Choose receipt image")}
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
            <p className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-1 text-[11px] font-medium text-warning">
              <Sparkles className="size-3" />
              {t("تُقرأ الصورة على جهازك — النتائج تقريبية، راجعها قبل الحفظ", "Read on your device — results are approximate, review before saving")}
            </p>
          </>
        )}
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t("أو", "or")}
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="transfer-text">{t("الصق رسالة التحويل", "Paste transfer message")}</Label>
          <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setText(SAMPLE)}>
            {t("جرّب مثالاً", "Try a sample")}
          </button>
        </div>
        <Textarea
          id="transfer-text"
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("مثلاً: تم تحويل مبلغ 15,000 SDG إلى …", "e.g. Transferred 15,000 SDG to …")}
        />
        <p className="text-[11px] text-muted-foreground">
          {t("يُقرأ النص على جهازك فقط باستخدام قواعد بسيطة — راجع النتيجة قبل الحفظ.", "Text is parsed on your device with simple rules — review before saving.")}
        </p>
        <Button type="button" className="h-11 w-full rounded-xl" onClick={parseText}>
          <FileText className="size-4" />
          {t("استخراج البيانات", "Extract details")}
        </Button>
      </div>

      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          <AlertTriangle className="size-4" />
          {error}
        </p>
      )}
    </div>
  );
}
