import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";
import { maskReference, type ExtractionResult } from "@/lib/finance/extraction";
import { decideCategory } from "@/lib/finance/categorization";
import { useApp } from "@/store/app-store";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TransactionForm, emptyForm, type TxFormValues } from "./TransactionForm";
import { ReceiptImport } from "./ReceiptImport";

function fromExtraction(r: ExtractionResult, categoryId = ""): TxFormValues {
  const base = emptyForm();
  return {
    ...base,
    amount: r.amount ? String(r.amount) : "",
    title: r.recipient ?? "",
    categoryId,
    date: r.date ?? base.date,
    reference: r.reference ?? "",
    notes: r.comment ?? "",
    paymentMethod: "bankak",
  };
}

export function AddExpenseDialog() {
  const {
    addDialog,
    closeAdd,
    t,
    transactions,
    categories,
    recipientRules,
    addTransaction,
    updateTransaction,
    addRecipientRule,
    openAdd,
  } = useApp();
  const [tab, setTab] = useState<"manual" | "receipt">("manual");
  const [sharedFile, setSharedFile] = useState<File>();
  const [review, setReview] = useState<{
    r: ExtractionResult;
    preview?: string | undefined;
  } | null>(null);
  const editing = addDialog.editId
    ? transactions.find((x) => x.id === addDialog.editId)
    : undefined;
  const decision = review
    ? decideCategory(
        { recipient: review.r.recipient, comment: review.r.comment },
        recipientRules,
        categories,
      )
    : {};
  const sourceLabel =
    decision.source === "comment"
      ? t("من التعليق", "From comment")
      : decision.source === "recipient_rule"
        ? t("قاعدة مستفيد محفوظة", "Saved recipient rule")
        : decision.source === "suggestion"
          ? t("اقتراح تلقائي", "Automatic suggestion")
          : t("اختيار يدوي", "Manual selection");

  useEffect(() => {
    return () => {
      if (review?.preview) URL.revokeObjectURL(review.preview);
    };
  }, [review?.preview]);

  useEffect(() => {
    if (addDialog.open) {
      setTab(addDialog.mode);
      setReview(null);
    }
  }, [addDialog.open, addDialog.mode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("shared") !== "receipt") return;

    window.history.replaceState({}, "", window.location.pathname);
    openAdd("receipt");
    fetch(`${import.meta.env.BASE_URL}__shared-receipt`, { cache: "no-store" })
      .then((response) => (response.ok ? response.blob() : undefined))
      .then((blob) => {
        if (!blob) return;
        setSharedFile(new File([blob], "bankak-receipt.jpg", { type: blob.type || "image/jpeg" }));
        navigator.serviceWorker.controller?.postMessage({ type: "clear-shared-receipt" });
      })
      .catch(() => undefined);
  }, [openAdd]);

  const done = (msg: string) => {
    toast.success(msg);
    closeAdd();
  };

  return (
    <Dialog open={addDialog.open} onOpenChange={(o) => !o && closeAdd()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader className="text-start">
          <DialogTitle>
            {editing
              ? t("تعديل المصروف", "Edit expense")
              : review
                ? t("راجع وأكّد", "Review & confirm")
                : t("مصروف جديد", "New expense")}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? t("حدّث تفاصيل العملية ثم احفظ.", "Update the details and save.")
              : review
                ? t(
                    "تأكد من القيم المستخرجة قبل الحفظ.",
                    "Check the extracted values before saving.",
                  )
                : t(
                    "أدخل المصروف يدوياً أو شارك إيصال بنكك.",
                    "Enter manually or share a Bankak receipt.",
                  )}
          </DialogDescription>
        </DialogHeader>

        {editing ? (
          <TransactionForm
            key={editing.id}
            initial={{
              amount: String(editing.amount),
              title: editing.title,
              date: editing.date,
              categoryId: editing.categoryId,
              paymentMethod: editing.paymentMethod,
              notes: editing.notes ?? "",
              reference: editing.reference ?? "",
            }}
            source={editing.source}
            submitLabel={t("حفظ التعديلات", "Save changes")}
            onCancel={closeAdd}
            onSubmit={(input) => {
              updateTransaction(editing.id, input);
              done(t("تم تحديث المصروف", "Expense updated"));
            }}
          />
        ) : review ? (
          <div className="space-y-4">
            <div className="flex gap-3 rounded-xl border border-warning/40 bg-warning-soft p-3 text-xs text-warning">
              <Info className="mt-0.5 size-4 shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold">
                  {review.r.method === "image_ocr"
                    ? t(
                        "قراءة تلقائية للصورة — النتائج تقريبية",
                        "Auto-read from image — results are approximate",
                      )
                    : t(
                        "استخراج تلقائي من النص — راجع القيم",
                        "Auto-extracted from text — check the values",
                      )}
                </p>
                {review.r.missing.length > 0 && (
                  <p>
                    {t(
                      "حقول تحتاج مراجعتك مظلّلة باللون الأصفر.",
                      "Fields needing your attention are highlighted.",
                    )}
                  </p>
                )}
              </div>
            </div>
            {review.preview && (
              <img
                src={review.preview}
                alt={t("صورة الإيصال", "Receipt image")}
                className="max-h-40 w-full rounded-xl border object-contain"
              />
            )}
            <div className="rounded-xl border bg-muted/40 px-3 py-2 text-xs">
              <span className="font-semibold">{t("مصدر التصنيف: ", "Category source: ")}</span>
              {sourceLabel}
              {decision.confidence !== undefined && (
                <span className="ms-2 text-muted-foreground">
                  ({Math.round(decision.confidence * 100)}%)
                </span>
              )}
            </div>
            <TransactionForm
              initial={fromExtraction(review.r, decision.categoryId)}
              source={review.r.method === "image_ocr" ? "receipt_image" : "transfer_text"}
              highlight={review.r.missing.map((m) => (m === "recipient" ? "title" : m))}
              submitLabel={t("تأكيد وحفظ", "Confirm & save")}
              onCancel={() => setReview(null)}
              onSubmit={(input) => {
                // never persist the full reference, image or raw OCR text
                const { reference, ...rest } = input;
                const masked = maskReference(reference);
                const categoryWasChanged =
                  decision.categoryId !== undefined && input.categoryId !== decision.categoryId;
                const effectiveSource = categoryWasChanged
                  ? "manual"
                  : (decision.source ?? "manual");
                const enriched = {
                  ...(masked ? { ...rest, reference: masked } : rest),
                  categorySource: effectiveSource,
                  appliedRuleId: categoryWasChanged ? undefined : decision.appliedRuleId,
                  ocrConfidence: review.r.fieldConfidence
                    ? Object.values(review.r.fieldConfidence).reduce((a, b) => a + (b ?? 0), 0) /
                      Object.values(review.r.fieldConfidence).length
                    : undefined,
                  fieldConfidence: review.r.fieldConfidence,
                } as typeof rest;
                addTransaction(enriched);
                if (
                  review.r.recipient &&
                  effectiveSource !== "recipient_rule" &&
                  typeof window !== "undefined" &&
                  window.confirm(
                    t(
                      "هل تريد حفظ هذا التصنيف لهذا المستفيد مستقبلاً؟",
                      "Save this category for this recipient in future?",
                    ),
                  )
                ) {
                  addRecipientRule(review.r.recipient, input.categoryId);
                }
                done(t("تم حفظ المصروف من الإيصال", "Expense saved from receipt"));
              }}
            />
            <button
              type="button"
              onClick={() => setReview(null)}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowRight className="size-3.5 ltr:rotate-180" />
              {t("رجوع للإيصال", "Back to receipt")}
            </button>
          </div>
        ) : (
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as "manual" | "receipt")}
            dir={undefined}
          >
            <TabsList className="grid w-full grid-cols-2 rounded-xl">
              <TabsTrigger value="manual" className="rounded-lg">
                {t("إدخال يدوي", "Manual")}
              </TabsTrigger>
              <TabsTrigger value="receipt" className="rounded-lg">
                {t("شارك إيصال بنكك", "Share Bankak receipt")}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="manual" className="pt-3">
              <TransactionForm
                initial={emptyForm()}
                source="manual"
                submitLabel={t("حفظ المصروف", "Save expense")}
                onSubmit={(input) => {
                  addTransaction(input);
                  done(t("تم حفظ المصروف", "Expense saved"));
                }}
              />
            </TabsContent>
            <TabsContent value="receipt" className="pt-3">
              <ReceiptImport
                initialFile={sharedFile}
                onExtracted={(r, preview) => setReview({ r, preview })}
              />
            </TabsContent>
          </Tabs>
        )}
        {!editing && !review && (
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <CheckCircle2 className="size-3.5" />
            {t("يُحفظ على جهازك ويعمل بدون إنترنت.", "Saved on your device, works offline.")}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
