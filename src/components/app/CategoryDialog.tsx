import { useState, type FormEvent } from "react";
import type { Category, CategoryColor, CategoryIconName } from "@/lib/finance/types";
import { useApp } from "@/store/app-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CATEGORY_ICONS, catColor } from "./CategoryIcon";
import { cn } from "@/lib/utils";

const COLORS: CategoryColor[] = [1, 2, 3, 4, 5, 6, 7, 8];

export function CategoryDialog({ open, onOpenChange, editing }: { open: boolean; onOpenChange: (o: boolean) => void; editing?: Category | undefined }) {
  const { t, addCategory, updateCategory } = useApp();
  const [nameAr, setNameAr] = useState(editing?.nameAr ?? "");
  const [nameEn, setNameEn] = useState(editing?.nameEn ?? "");
  const [icon, setIcon] = useState<CategoryIconName>(editing?.icon ?? "ShoppingBag");
  const [color, setColor] = useState<CategoryColor>(editing?.color ?? 1);
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) {
      setError(t("أدخل اسم التصنيف بالعربية", "Enter the Arabic name"));
      return;
    }
    const data = { nameAr: nameAr.trim(), nameEn: nameEn.trim() || nameAr.trim(), icon, color };
    if (editing) updateCategory({ ...editing, ...data });
    else addCategory(data);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader className="text-start">
          <DialogTitle>{editing ? t("تعديل التصنيف", "Edit category") : t("تصنيف جديد", "New category")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cat-ar">{t("الاسم بالعربية", "Arabic name")}</Label>
              <Input id="cat-ar" value={nameAr} onChange={(e) => setNameAr(e.target.value)} aria-invalid={!!error} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-en">{t("الاسم بالإنجليزية", "English name")}</Label>
              <Input id="cat-en" dir="ltr" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </div>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">{t("الأيقونة", "Icon")}</legend>
            <div className="grid grid-cols-8 gap-1.5">
              {(Object.keys(CATEGORY_ICONS) as CategoryIconName[]).map((k) => {
                const I = CATEGORY_ICONS[k];
                return (
                  <button
                    key={k}
                    type="button"
                    aria-label={k}
                    aria-pressed={icon === k}
                    onClick={() => setIcon(k)}
                    className={cn("flex aspect-square items-center justify-center rounded-lg border hover:bg-muted", icon === k && "border-primary bg-primary-soft")}
                  >
                    <I className="size-4" />
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">{t("اللون", "Color")}</legend>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`${t("لون", "Color")} ${c}`}
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  className={cn("size-8 rounded-full ring-offset-2 ring-offset-background", color === c && "ring-2 ring-foreground")}
                  style={{ backgroundColor: catColor(c) }}
                />
              ))}
            </div>
          </fieldset>
          <Button type="submit" className="h-11 w-full rounded-xl">{editing ? t("حفظ", "Save") : t("إضافة التصنيف", "Add category")}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
