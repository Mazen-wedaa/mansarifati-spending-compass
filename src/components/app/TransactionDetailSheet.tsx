import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/store/app-store";
import { PAYMENT_LABELS, formatDate } from "@/lib/finance/format";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "./CategoryIcon";

export function TransactionDetailSheet() {
  const { detailId, openDetail, transactions, categoryById, categoryName, money, lang, t, deleteTransaction, openAdd } = useApp();
  const tx = transactions.find((x) => x.id === detailId);
  const cat = tx ? categoryById(tx.categoryId) : null;

  const sourceLabel = (s: string) =>
    s === "receipt_image" ? t("صورة إيصال", "Receipt image") : s === "transfer_text" ? t("رسالة تحويل", "Transfer message") : t("إدخال يدوي", "Manual entry");

  return (
    <Sheet open={!!tx} onOpenChange={(o) => !o && openDetail(null)}>
      <SheetContent side="bottom" className="mx-auto max-h-[90vh] max-w-lg overflow-y-auto rounded-t-3xl">
        {tx && cat && (
          <>
            <SheetHeader className="items-center text-center">
              <CategoryIcon category={cat} size="lg" />
              <SheetTitle className="mt-2 text-lg">{tx.title}</SheetTitle>
              <SheetDescription>{categoryName(cat)}</SheetDescription>
              <p className="tabular mt-1 text-3xl font-bold">{money(tx.amount)}</p>
            </SheetHeader>
            <dl className="mx-4 mt-4 divide-y rounded-xl border text-sm">
              {[
                [t("التاريخ", "Date"), formatDate(tx.date, lang, "EEEE d MMMM yyyy")],
                [t("طريقة الدفع", "Payment"), lang === "ar" ? PAYMENT_LABELS[tx.paymentMethod].ar : PAYMENT_LABELS[tx.paymentMethod].en],
                [t("المصدر", "Source"), sourceLabel(tx.source)],
                [t("رقم العملية", "Reference"), tx.reference ?? "—"],
                [t("ملاحظات", "Notes"), tx.notes ?? "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-3 py-2.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-end font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            {tx.isDemo && (
              <p className="mx-4 mt-3 text-center text-[11px] text-muted-foreground">{t("هذه عملية من البيانات التجريبية", "This is a demo transaction")}</p>
            )}
            <div className="flex gap-2 p-4">
              <Button
                variant="outline"
                className="h-11 flex-1 rounded-xl"
                onClick={() => {
                  openDetail(null);
                  openAdd("manual", tx.id);
                }}
              >
                <Pencil className="size-4" />
                {t("تعديل", "Edit")}
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="h-11 flex-1 rounded-xl text-destructive hover:text-destructive">
                    <Trash2 className="size-4" />
                    {t("حذف", "Delete")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-2xl">
                  <AlertDialogHeader className="text-start">
                    <AlertDialogTitle>{t("حذف هذا المصروف؟", "Delete this expense?")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t(`سيتم حذف «${tx.title}» نهائياً من جهازك.`, `"${tx.title}" will be permanently removed from this device.`)}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="gap-2">
                    <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => {
                        deleteTransaction(tx.id);
                        openDetail(null);
                        toast.success(t("تم حذف المصروف", "Expense deleted"));
                      }}
                    >
                      {t("حذف", "Delete")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
