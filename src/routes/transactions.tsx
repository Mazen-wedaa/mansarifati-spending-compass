import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { subDays, subMonths } from "date-fns";
import { Search, SearchX } from "lucide-react";
import { useApp } from "@/store/app-store";
import { monthRange, toKey, sum, type DateRange } from "@/lib/finance/analytics";
import { formatDate } from "@/lib/finance/format";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, EmptyState } from "@/components/app/PageHeader";
import { TransactionRow } from "@/components/app/TransactionRow";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "العمليات — منصرفاتي" },
      { name: "description", content: "ابحث وصفّ كل مصروفاتك." },
      { property: "og:title", content: "العمليات — منصرفاتي" },
      { property: "og:description", content: "ابحث وصفّ كل مصروفاتك." },
    ],
  }),
  component: TransactionsPage,
});

type Preset = "all" | "7d" | "month" | "last" | "custom";

function TransactionsPage() {
  const { transactions, categories, categoryName, t, lang, money } = useApp();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [preset, setPreset] = useState<Preset>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const range: DateRange | null = useMemo(() => {
    const now = new Date();
    if (preset === "7d") return { from: toKey(subDays(now, 6)), to: toKey(now) };
    if (preset === "month") return monthRange(now);
    if (preset === "last") return monthRange(subMonths(now, 1));
    if (preset === "custom" && from && to) return { from, to };
    return null;
  }, [preset, from, to]);

  const filtered = transactions.filter((x) => {
    if (cat !== "all" && x.categoryId !== cat) return false;
    if (range && (x.date < range.from || x.date > range.to)) return false;
    if (q && !`${x.title} ${x.notes ?? ""} ${x.reference ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const groups = filtered.reduce<Record<string, typeof filtered>>((acc, x) => {
    (acc[x.date] ??= []).push(x);
    return acc;
  }, {});

  const reset = () => {
    setQ("");
    setCat("all");
    setPreset("all");
  };

  return (
    <div>
      <PageHeader title={t("العمليات", "Transactions")} subtitle={`${filtered.length} ${t("عملية", "items")} · ${money(sum(filtered))}`} />
      <div className="surface mb-4 grid gap-2 p-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label={t("بحث", "Search")} placeholder={t("ابحث بالاسم أو رقم العملية", "Search by name or reference")} value={q} onChange={(e) => setQ(e.target.value)} className="ps-9" />
        </div>
        <Select value={preset} onValueChange={(v) => setPreset(v as Preset)}>
          <SelectTrigger className="sm:w-40" aria-label={t("الفترة", "Period")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("كل الفترات", "All time")}</SelectItem>
            <SelectItem value="7d">{t("آخر 7 أيام", "Last 7 days")}</SelectItem>
            <SelectItem value="month">{t("هذا الشهر", "This month")}</SelectItem>
            <SelectItem value="last">{t("الشهر الماضي", "Last month")}</SelectItem>
            <SelectItem value="custom">{t("فترة مخصصة", "Custom")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="sm:w-40" aria-label={t("التصنيف", "Category")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("كل التصنيفات", "All categories")}</SelectItem>
            {categories.map((c) => <SelectItem key={c.id} value={c.id}>{categoryName(c)}</SelectItem>)}
          </SelectContent>
        </Select>
        {preset === "custom" && (
          <div className="grid grid-cols-2 gap-2 sm:col-span-3">
            <Input type="date" aria-label={t("من", "From")} value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input type="date" aria-label={t("إلى", "To")} value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="surface">
          <EmptyState icon={<SearchX className="size-6" />} title={t("لا توجد نتائج", "No results")} body={t("جرّب تغيير البحث أو الفلاتر.", "Try changing search or filters.")} action={<Button variant="outline" onClick={reset}>{t("مسح الفلاتر", "Clear filters")}</Button>} />
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groups).map(([date, items]) => (
            <section key={date} className="surface p-2">
              <div className="flex justify-between px-2 py-1.5 text-xs font-medium text-muted-foreground">
                <span>{formatDate(date, lang, "EEEE d MMMM")}</span>
                <span className="tabular">{money(sum(items))}</span>
              </div>
              {items.map((tx) => <TransactionRow key={tx.id} tx={tx} showDate={false} />)}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
