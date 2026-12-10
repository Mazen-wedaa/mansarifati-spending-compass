import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Download, HardDrive, Info, RotateCcw, Trash2, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/store/app-store";
import { useOnline } from "@/hooks/use-online";
import { exportCsv, exportJson } from "@/lib/finance/export";
import type { Language, ThemePref } from "@/lib/finance/types";
import type { RecipientCategoryRule } from "@/lib/finance/types";
import { normalizeRecipientName } from "@/lib/finance/categorization";
import { PageHeader } from "@/components/app/PageHeader";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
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

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "الإعدادات — منصرفاتي" },
      { name: "description", content: "اللغة والمظهر والخصوصية وتصدير البيانات." },
      { property: "og:title", content: "الإعدادات — منصرفاتي" },
      { property: "og:description", content: "اللغة والمظهر والخصوصية وتصدير البيانات." },
    ],
  }),
  component: SettingsPage,
});

function Row({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <div>
        <p className="text-sm font-medium">{title}</p>
        {desc && <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function Seg<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { v: T; l: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-xl bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.v}
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-xs font-medium",
            value === o.v ? "bg-card shadow-card" : "text-muted-foreground",
          )}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

function Confirm({
  trigger,
  title,
  body,
  onOk,
}: {
  trigger: ReactNode;
  title: string;
  body: string;
  onOk: () => void;
}) {
  const { t } = useApp();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader className="text-start">
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel>{t("إلغاء", "Cancel")}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={onOk}
          >
            {t("تأكيد", "Confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function SettingsPage() {
  const {
    settings,
    updateSettings,
    t,
    transactions,
    categories,
    recipientRules,
    addRecipientRule,
    updateRecipientRule,
    deleteRecipientRule,
    toggleRecipientRule,
    resetDemo,
    clearAll,
  } = useApp();
  const [ruleSearch, setRuleSearch] = useState("");
  const [newRecipient, setNewRecipient] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const online = useOnline();
  const card = "surface divide-y overflow-hidden";

  return (
    <div className="space-y-5">
      <PageHeader title={t("الإعدادات", "Settings")} />

      <section className={card}>
        <Row title={t("اللغة", "Language")}>
          <Seg<Language>
            value={settings.language}
            onChange={(v) => updateSettings({ language: v })}
            options={[
              { v: "ar", l: "العربية" },
              { v: "en", l: "English" },
            ]}
          />
        </Row>
        <Row title={t("المظهر", "Theme")}>
          <Seg<ThemePref>
            value={settings.theme}
            onChange={(v) => updateSettings({ theme: v })}
            options={[
              { v: "light", l: t("فاتح", "Light") },
              { v: "dark", l: t("داكن", "Dark") },
              { v: "system", l: t("تلقائي", "Auto") },
            ]}
          />
        </Row>
        <Row title={t("العملة", "Currency")} desc={t("الجنيه السوداني", "Sudanese pound")}>
          <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-bold">SDG</span>
        </Row>
      </section>

      <section className={card}>
        <Row
          title={t("إخفاء المبالغ", "Hide amounts")}
          desc={t("مفيد عند عرض الشاشة لآخرين", "Useful when showing your screen")}
        >
          <Switch
            checked={settings.hideAmounts}
            onCheckedChange={(v) => updateSettings({ hideAmounts: v })}
            aria-label={t("إخفاء المبالغ", "Hide amounts")}
          />
        </Row>
        <div className="flex gap-3 px-4 py-3.5 text-xs text-muted-foreground">
          <HardDrive className="size-4 shrink-0 text-primary" />
          <p className="leading-relaxed">
            {t(
              `الحالة: ${online ? "متصل" : "غير متصل"}. كل بياناتك (${transactions.length} عملية) محفوظة على هذا المتصفح فقط وتعمل بدون إنترنت. لا توجد مزامنة سحابية ولا تشفير مفعّل حالياً.`,
              `Status: ${online ? "online" : "offline"}. All your data (${transactions.length} transactions) is stored in this browser only and works offline. There is no cloud sync or encryption enabled yet.`,
            )}
          </p>
        </div>
      </section>

      <RecipientRulesSection
        t={t}
        rules={recipientRules}
        categories={categories}
        transactions={transactions}
        search={ruleSearch}
        onSearch={setRuleSearch}
        newRecipient={newRecipient}
        newCategory={newCategory}
        onNewRecipient={setNewRecipient}
        onNewCategory={setNewCategory}
        onAdd={() => {
          if (!newRecipient.trim() || !newCategory) return;
          addRecipientRule(newRecipient, newCategory);
          setNewRecipient("");
          setNewCategory("");
        }}
        onUpdate={updateRecipientRule}
        onDelete={deleteRecipientRule}
        onToggle={toggleRecipientRule}
      />

      <section className={card}>
        <Row
          title={t("تصدير البيانات", "Export data")}
          desc={t("نزّل نسخة من عملياتك", "Download a copy of your transactions")}
        >
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                exportCsv(transactions, categories);
                toast.success(t("تم التصدير", "Exported"));
              }}
            >
              <Download className="size-4" />
              CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                exportJson({ transactions, categories });
                toast.success(t("تم التصدير", "Exported"));
              }}
            >
              <Download className="size-4" />
              JSON
            </Button>
          </div>
        </Row>
        <Row title={t("استعادة البيانات التجريبية", "Restore demo data")}>
          <Confirm
            title={t("استعادة البيانات التجريبية؟", "Restore demo data?")}
            body={t(
              "سيتم استبدال كل العمليات والتصنيفات الحالية.",
              "All current transactions and categories will be replaced.",
            )}
            onOk={() => {
              resetDemo();
              toast.success(t("تمت الاستعادة", "Restored"));
            }}
            trigger={
              <Button size="sm" variant="outline">
                <RotateCcw className="size-4" />
                {t("استعادة", "Restore")}
              </Button>
            }
          />
        </Row>
        <Row
          title={t("حذف كل العمليات", "Delete all transactions")}
          desc={t("لا يمكن التراجع", "This can't be undone")}
        >
          <Confirm
            title={t("حذف كل العمليات؟", "Delete everything?")}
            body={t(
              "سيتم حذف كل العمليات من هذا الجهاز نهائياً.",
              "All transactions will be permanently removed from this device.",
            )}
            onOk={() => {
              clearAll();
              toast.success(t("تم الحذف", "Deleted"));
            }}
            trigger={
              <Button
                size="sm"
                variant="outline"
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
                {t("حذف", "Delete")}
              </Button>
            }
          />
        </Row>
      </section>

      <section className="surface flex gap-3 p-4 text-xs text-muted-foreground">
        <Info className="size-4 shrink-0" />
        <p className="leading-relaxed">
          {t(
            "منصرفاتي — الإصدار 0.1 (تجريبي). قراءة صور الإيصالات ميزة تجريبية؛ قراءة نص رسائل التحويل تتم على جهازك. لا يوجد ربط مباشر مع بنك الخرطوم.",
            "Mansarifati — v0.1 (preview). Receipt image reading is a demo; transfer-text parsing runs on your device. There is no direct Bank of Khartoum integration.",
          )}
        </p>
      </section>
    </div>
  );
}

function RecipientRulesSection({
  t,
  rules,
  categories,
  transactions,
  search,
  onSearch,
  newRecipient,
  newCategory,
  onNewRecipient,
  onNewCategory,
  onAdd,
  onUpdate,
  onDelete,
  onToggle,
}: {
  t: (ar: string, en: string) => string;
  rules: RecipientCategoryRule[];
  categories: Array<{ id: string; nameAr: string }>;
  transactions: Array<{ appliedRuleId?: string | undefined }>;
  search: string;
  onSearch: (value: string) => void;
  newRecipient: string;
  newCategory: string;
  onNewRecipient: (value: string) => void;
  onNewCategory: (value: string) => void;
  onAdd: () => void;
  onUpdate: (rule: RecipientCategoryRule) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
}) {
  const filtered = useMemo(
    () =>
      rules.filter((r) =>
        normalizeRecipientName(r.displayRecipientName).includes(normalizeRecipientName(search)),
      ),
    [rules, search],
  );
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.nameAr ?? id;
  return (
    <section className="surface overflow-hidden">
      <div className="border-b px-4 py-3">
        <p className="text-sm font-medium">
          {t("قواعد التصنيف التلقائي", "Automatic categorization rules")}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t(
            "تُطبّق على المستفيد المطابق تماماً بعد فحص التعليق.",
            "Applied to an exact recipient match after checking the comment.",
          )}
        </p>
      </div>
      <div className="grid gap-2 border-b p-4 sm:grid-cols-[1fr_1fr_auto]">
        <Input
          value={newRecipient}
          onChange={(e) => onNewRecipient(e.target.value)}
          placeholder={t("اسم المستفيد", "Recipient name")}
        />
        <Select value={newCategory} onValueChange={onNewCategory}>
          <SelectTrigger>
            <SelectValue placeholder={t("التصنيف", "Category")} />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nameAr}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={onAdd} disabled={!newRecipient.trim() || !newCategory}>
          <Plus className="size-4" />
          {t("إضافة", "Add")}
        </Button>
      </div>
      <div className="border-b p-4">
        <Input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={t("ابحث في القواعد", "Search rules")}
        />
      </div>
      {filtered.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">
          {t("لا توجد قواعد بعد.", "No rules yet.")}
        </p>
      ) : (
        filtered.map((rule) => {
          const count = transactions.filter((tx) => tx.appliedRuleId === rule.id).length;
          return (
            <div
              key={rule.id}
              className="grid gap-2 border-b p-4 last:border-b-0 sm:grid-cols-[1fr_1fr_auto_auto_auto] sm:items-center"
            >
              <Input
                defaultValue={rule.displayRecipientName}
                onBlur={(e) =>
                  e.target.value.trim() &&
                  onUpdate({ ...rule, displayRecipientName: e.target.value })
                }
              />
              <Select
                value={rule.categoryId}
                onValueChange={(v) => onUpdate({ ...rule, categoryId: v })}
              >
                <SelectTrigger>
                  <SelectValue>{categoryName(rule.categoryId)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nameAr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground">
                {count} {t("عملية", "uses")}
              </span>
              <Button size="sm" variant="outline" onClick={() => onToggle(rule.id)}>
                {rule.isActive ? t("مفعلة", "Active") : t("معطلة", "Paused")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => onDelete(rule.id)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          );
        })
      )}
    </section>
  );
}
