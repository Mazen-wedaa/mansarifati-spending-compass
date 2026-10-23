import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import type { PaymentMethod, TransactionInput } from "@/lib/finance/types";
import { PAYMENT_LABELS, PAYMENT_METHODS } from "@/lib/finance/format";
import { normalizeDigits } from "@/lib/finance/extraction";
import { useApp } from "@/store/app-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CategoryIcon } from "./CategoryIcon";
import { cn } from "@/lib/utils";

export interface TxFormValues {
  amount: string;
  title: string;
  date: string;
  categoryId: string;
  paymentMethod: PaymentMethod;
  notes: string;
  reference: string;
}

export const emptyForm = (): TxFormValues => ({
  amount: "",
  title: "",
  date: format(new Date(), "yyyy-MM-dd"),
  categoryId: "",
  paymentMethod: "bankak",
  notes: "",
  reference: "",
});

type Errors = Partial<Record<"amount" | "title" | "date" | "categoryId", string>>;

export function TransactionForm({
  initial,
  source,
  submitLabel,
  onSubmit,
  onCancel,
  highlight = [],
}: {
  initial: TxFormValues;
  source: TransactionInput["source"];
  submitLabel: string;
  onSubmit: (input: TransactionInput) => void;
  onCancel?: () => void;
  highlight?: string[];
}) {
  const { t, categories, categoryName, lang } = useApp();
  const [v, setV] = useState<TxFormValues>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof TxFormValues>(k: K, val: TxFormValues[K]) => setV((p) => ({ ...p, [k]: val }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(normalizeDigits(v.amount).replace(/,/g, ""));
    const errs: Errors = {};
    if (!v.amount || !Number.isFinite(amount) || amount <= 0) errs.amount = t("أدخل مبلغاً صحيحاً أكبر من صفر", "Enter a valid amount above zero");
    if (!v.title.trim()) errs.title = t("أدخل اسم الجهة أو وصف المصروف", "Enter a merchant or description");
    if (!v.date) errs.date = t("اختر التاريخ", "Pick a date");
    if (!v.categoryId) errs.categoryId = t("اختر تصنيفاً", "Choose a category");
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({
      amount,
      title: v.title.trim(),
      date: v.date,
      categoryId: v.categoryId,
      paymentMethod: v.paymentMethod,
      notes: v.notes.trim() || undefined,
      reference: v.reference.trim() || undefined,
      source,
    });
  };

  const hl = (k: string) => highlight.includes(k) && "border-warning ring-1 ring-warning/40";

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="amount">{t("المبلغ (ج.س)", "Amount (SDG)")}</Label>
        <Input
          id="amount"
          inputMode="decimal"
          autoFocus
          placeholder="0"
          value={v.amount}
          onChange={(e) => set("amount", e.target.value)}
          aria-invalid={!!errors.amount}
          aria-describedby={errors.amount ? "amount-err" : undefined}
          className={cn("tabular h-14 text-2xl font-bold", hl("amount"))}
        />
        {errors.amount && <p id="amount-err" className="text-xs text-destructive">{errors.amount}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="title">{t("الجهة / الوصف", "Merchant / description")}</Label>
        <Input
          id="title"
          placeholder={t("مثلاً: سوبرماركت الواحة", "e.g. Al Waha Supermarket")}
          value={v.title}
          onChange={(e) => set("title", e.target.value)}
          aria-invalid={!!errors.title}
          className={cn(hl("title"))}
        />
        {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">{t("التصنيف", "Category")}</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={v.categoryId === c.id}
              onClick={() => set("categoryId", c.id)}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-xl border p-2 text-[11px] font-medium transition-colors hover:bg-muted",
                v.categoryId === c.id && "border-primary bg-primary-soft text-accent-foreground",
              )}
            >
              <CategoryIcon category={c} size="sm" />
              <span className="line-clamp-1">{categoryName(c)}</span>
            </button>
          ))}
        </div>
        {errors.categoryId && <p className="text-xs text-destructive">{errors.categoryId}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="date">{t("التاريخ", "Date")}</Label>
          <Input id="date" type="date" value={v.date} onChange={(e) => set("date", e.target.value)} className={cn(hl("date"))} />
          {errors.date && <p className="text-xs text-destructive">{errors.date}</p>}
        </div>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">{t("طريقة الدفع", "Payment method")}</legend>
          <div className="flex flex-wrap gap-1.5">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={v.paymentMethod === m}
                onClick={() => set("paymentMethod", m)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-muted",
                  v.paymentMethod === m && "border-primary bg-primary-soft text-accent-foreground",
                )}
              >
                {lang === "ar" ? PAYMENT_LABELS[m].ar : PAYMENT_LABELS[m].en}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ref">{t("رقم العملية (اختياري)", "Reference (optional)")}</Label>
        <Input id="ref" dir="ltr" value={v.reference} onChange={(e) => set("reference", e.target.value)} className={cn("text-start", hl("reference"))} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">{t("ملاحظات (اختياري)", "Notes (optional)")}</Label>
        <Textarea id="notes" rows={2} value={v.notes} onChange={(e) => set("notes", e.target.value)} />
      </div>

      <div className="flex gap-2 pt-1">
        <Button type="submit" className="h-11 flex-1 rounded-xl">{submitLabel}</Button>
        {onCancel && (
          <Button type="button" variant="outline" className="h-11 rounded-xl" onClick={onCancel}>
            {t("إلغاء", "Cancel")}
          </Button>
        )}
      </div>
    </form>
  );
}
