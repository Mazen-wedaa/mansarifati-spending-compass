import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";
import { maskReference, type ExtractionResult } from "@/lib/finance/extraction";
import { useApp } from "@/store/app-store";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TransactionForm, emptyForm, type TxFormValues } from "./TransactionForm";
import { ReceiptImport } from "./ReceiptImport";

function fromExtraction(r: ExtractionResult): TxFormValues {
  const base = emptyForm();
  return {
    ...base,
    amount: r.amount ? String(r.amount) : "",
    title: r.recipient ?? "",
    date: r.date ?? base.date,
    reference: r.reference ?? "",
    paymentMethod: "bankak",
  };
}

export function AddExpenseDialog() {
  const { addDialog, closeAdd, t, transactions, addTransaction, updateTransaction } = useApp();
  const [tab, setTab] = useState<"manual" | "receipt">("manual");
  const [review, setReview] = useState<{ r: ExtractionResult; preview?: string | undefined } | null>(null);
  const editing = addDialog.editId ? transactions.find((x) => x.id === addDialog.editId) : undefined;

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

  const done = (msg: string) => {
    toast.success(msg);
    closeAdd();
  };

  return (
    <Dialog open={addDialog.open} onOpenChange={(o) => !o && closeAdd()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-lg">
        <DialogHeader className="text-start">
          <DialogTitle>
            {editing ? t("تعديل المصروف", "Edit expense") : review ? t("راجع وأكّد", "Review & confirm") : t("مصروف جديد", "New expense")}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? t("حدّث تفاصيل العملية ثم احفظ.", "Update the details and save.")
              : review
                ? t("تأكد من القيم المستخرجة قبل الحفظ.", "Check the extracted values before saving.")
                : t("أدخل المصروف يدوياً أو شارك إيصال بنكك.", "Enter manually or share a Bankak receipt.")}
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
                    ? t("قراءة تلقائية للصورة — النتائج تقريبية", "Auto-read from image — results are approximate")
                    : t("استخراج تلقائي من النص — راجع القيم", "Auto-extracted from text — check the values")}
                </p>
                {review.r.missing.length > 0 && (
                  <p>{t("حقول تحتاج مراجعتك مظلّلة باللون الأصفر.", "Fields needing your attention are highlighted.")}</p>
                )}
              </div>
            </div>
            {review.preview && (
              <img src={review.preview} alt={t("صورة الإيصال", "Receipt image")} className="max-h-40 w-full rounded-xl border object-contain" />
            )}
            <TransactionForm
              initial={fromExtraction(review.r)}
              source={review.r.method === "image_ocr" ? "receipt_image" : "transfer_text"}
              highlight={review.r.missing.map((m) => (m === "recipient" ? "title" : m))}
              submitLabel={t("تأكيد وحفظ", "Confirm & save")}
              onCancel={() => setReview(null)}
              onSubmit={(input) => {
                // never persist the full reference, image or raw OCR text
                const { reference, ...rest } = input;
                const masked = maskReference(reference);
                addTransaction(masked ? { ...rest, reference: masked } : rest);
                done(t("تم حفظ المصروف من الإيصال", "Expense saved from receipt"));
              }}
            />
            <button type="button" onClick={() => setReview(null)} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
              <ArrowRight className="size-3.5 ltr:rotate-180" />
              {t("رجوع للإيصال", "Back to receipt")}
            </button>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={(v) => setTab(v as "manual" | "receipt")} dir={undefined}>
            <TabsList className="grid w-full grid-cols-2 rounded-xl">
              <TabsTrigger value="manual" className="rounded-lg">{t("إدخال يدوي", "Manual")}</TabsTrigger>
              <TabsTrigger value="receipt" className="rounded-lg">{t("شارك إيصال بنكك", "Share Bankak receipt")}</TabsTrigger>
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
              <ReceiptImport onExtracted={(r, preview) => setReview({ r, preview })} />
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
