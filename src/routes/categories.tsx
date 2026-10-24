import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/store/app-store";
import type { Category } from "@/lib/finance/types";
import { monthRange, inRange, sum } from "@/lib/finance/analytics";
import { PageHeader } from "@/components/app/PageHeader";
import { CategoryIcon } from "@/components/app/CategoryIcon";
import { CategoryDialog } from "@/components/app/CategoryDialog";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "التصنيفات — منصرفاتي" },
      { name: "description", content: "نظّم مصروفاتك بتصنيفات خاصة بك." },
      { property: "og:title", content: "التصنيفات — منصرفاتي" },
      { property: "og:description", content: "نظّم مصروفاتك بتصنيفات خاصة بك." },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const { categories, transactions, categoryName, t, money, deleteCategory } = useApp();
  const [dialog, setDialog] = useState<{ open: boolean; editing?: Category | undefined; key: number }>({ open: false, key: 0 });
  const cur = monthRange(new Date());
  const open = (editing?: Category) => setDialog((d) => ({ open: true, editing, key: d.key + 1 }));

  return (
    <div>
      <PageHeader
        title={t("التصنيفات", "Categories")}
        subtitle={t("إجمالي هذا الشهر لكل تصنيف", "This month's total per category")}
        action={<Button className="rounded-xl" onClick={() => open()}><Plus className="size-4" />{t("تصنيف جديد", "New")}</Button>}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => {
          const txs = transactions.filter((x) => x.categoryId === c.id && inRange(x, cur));
          return (
            <div key={c.id} className="surface flex items-center gap-3 p-4">
              <CategoryIcon category={c} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{categoryName(c)}</p>
                <p className="tabular text-sm text-muted-foreground">{money(sum(txs))} · {txs.length} {t("عملية", "tx")}</p>
              </div>
              <Button size="icon" variant="ghost" aria-label={t("تعديل", "Edit")} onClick={() => open(c)}><Pencil className="size-4" /></Button>
              {c.id !== "other" && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost" aria-label={t("حذف", "Delete")} className="text-destructive hover:text-destructive"><Trash2 className="size-4" /></Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="rounded-2xl">
                    <AlertDialogHeader className="text-start">
                      <AlertDialogTitle>{t("حذف التصنيف؟", "Delete category?")}</AlertDialogTitle>
                      <AlertDialogDescription>{t("ستنتقل عملياته إلى تصنيف «أخرى».", "Its transactions will move to “Other”.")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="gap-2">
                      <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
                      <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteCategory(c.id)}>{t("حذف", "Delete")}</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          );
        })}
      </div>
      <CategoryDialog key={dialog.key} open={dialog.open} editing={dialog.editing} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} />
    </div>
  );
}
