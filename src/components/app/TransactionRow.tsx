import { FileText, ImageIcon } from "lucide-react";
import type { Transaction } from "@/lib/finance/types";
import { PAYMENT_LABELS, formatDate } from "@/lib/finance/format";
import { useApp } from "@/store/app-store";
import { CategoryIcon } from "./CategoryIcon";

export function TransactionRow({ tx, showDate = true }: { tx: Transaction; showDate?: boolean }) {
  const { categoryById, categoryName, money, lang, t, openDetail } = useApp();
  const cat = categoryById(tx.categoryId);
  const pm = PAYMENT_LABELS[tx.paymentMethod];
  return (
    <button
      type="button"
      onClick={() => openDetail(tx.id)}
      className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-start transition-colors hover:bg-muted/70"
    >
      <CategoryIcon category={cat} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{tx.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <span>{categoryName(cat)}</span>
          <span aria-hidden>·</span>
          <span className="rounded-md bg-secondary px-1.5 py-px text-[11px] font-medium text-secondary-foreground">
            {lang === "ar" ? pm.ar : pm.en}
          </span>
          {tx.source !== "manual" && (
            <span className="inline-flex items-center gap-1 text-[11px]" title={t("مضاف من إيصال", "Added from receipt")}>
              {tx.source === "receipt_image" ? <ImageIcon className="size-3" /> : <FileText className="size-3" />}
              {t("إيصال", "Receipt")}
            </span>
          )}
          {showDate && (
            <>
              <span aria-hidden>·</span>
              <span>{formatDate(tx.date, lang, "d MMM")}</span>
            </>
          )}
        </div>
      </div>
      <p className="tabular shrink-0 text-sm font-bold">−{money(tx.amount)}</p>
    </button>
  );
}
