import { createFileRoute, Link } from "@tanstack/react-router";
import { subDays, subMonths } from "date-fns";
import { ArrowDownRight, ArrowUpRight, Plus, ReceiptText, Wallet } from "lucide-react";
import { useApp } from "@/store/app-store";
import { dailySeries, monthRange, percentChange, toKey, totalInRange, totalsByCategory, inRange } from "@/lib/finance/analytics";
import { formatDate } from "@/lib/finance/format";
import { Button } from "@/components/ui/button";
import { TrendChart, CategoryBars } from "@/components/app/charts";
import { TransactionRow } from "@/components/app/TransactionRow";
import { EmptyState } from "@/components/app/PageHeader";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "الرئيسية — منصرفاتي" },
      { name: "description", content: "ملخص مصروفاتك لهذا الشهر بالجنيه السوداني." },
      { property: "og:title", content: "منصرفاتي — الرئيسية" },
      { property: "og:description", content: "ملخص مصروفاتك لهذا الشهر." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { transactions, t, money, lang, openAdd, settings } = useApp();
  const now = new Date();
  const cur = monthRange(now);
  const prev = monthRange(subMonths(now, 1));
  const monthTx = transactions.filter((x) => inRange(x, cur));
  const total = totalInRange(transactions, cur);
  const prevTotal = totalInRange(transactions, prev);
  const delta = percentChange(total, prevTotal);
  const trend = dailySeries(transactions, { from: toKey(subDays(now, 29)), to: toKey(now) });
  const cats = totalsByCategory(monthTx);

  return (
    <div className="space-y-5">
      {settings.demoMode && (
        <p className="rounded-xl border bg-card px-3 py-2 text-xs text-muted-foreground">
          {t("تعرض البيانات أمثلة تجريبية. يمكنك مسحها من الإعدادات.", "Showing demo data. You can clear it in Settings.")}
        </p>
      )}
      <section className="hero-surface p-5 sm:p-7">
        <p className="text-sm opacity-80">{t("مصروفات", "Spending in")} {formatDate(cur.from, lang, "MMMM yyyy")}</p>
        <p className="tabular mt-2 text-4xl font-bold sm:text-5xl">{money(total)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-hero-foreground/15 px-2.5 py-1">{monthTx.length} {t("عملية", "transactions")}</span>
          {delta !== null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-hero-foreground/15 px-2.5 py-1">
              {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
              {Math.abs(Math.round(delta))}% {delta >= 0 ? t("أكثر من الشهر الماضي", "more than last month") : t("أقل من الشهر الماضي", "less than last month")}
            </span>
          )}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex">
          <Button variant="secondary" className="h-11 rounded-xl" onClick={() => openAdd("receipt")}>
            <ReceiptText className="size-4" />
            {t("شارك إيصال بنكك", "Share Bankak receipt")}
          </Button>
          <Button variant="outline" className="h-11 rounded-xl border-hero-foreground/30 bg-transparent text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground" onClick={() => openAdd("manual")}>
            <Plus className="size-4" />
            {t("إضافة مصروف", "Add expense")}
          </Button>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-5">
        <section className="surface p-5 lg:col-span-3">
          <h2 className="font-semibold">{t("آخر 30 يوماً", "Last 30 days")}</h2>
          <TrendChart data={trend} />
        </section>
        <section className="surface p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold">{t("حسب التصنيف", "By category")}</h2>
          {cats.length ? <CategoryBars data={cats} limit={5} /> : <p className="text-sm text-muted-foreground">{t("لا توجد مصروفات هذا الشهر", "No spending this month")}</p>}
        </section>
      </div>

      <section className="surface p-3 sm:p-4">
        <div className="flex items-center justify-between px-2 pb-2">
          <h2 className="font-semibold">{t("آخر العمليات", "Recent")}</h2>
          <Link to="/transactions" className="text-sm font-medium text-primary hover:underline">{t("عرض الكل", "View all")}</Link>
        </div>
        {transactions.length ? (
          transactions.slice(0, 6).map((tx) => <TransactionRow key={tx.id} tx={tx} />)
        ) : (
          <EmptyState icon={<Wallet className="size-6" />} title={t("لا توجد عمليات بعد", "No transactions yet")} action={<Button onClick={() => openAdd()}>{t("أضف أول مصروف", "Add your first")}</Button>} />
        )}
      </section>
    </div>
  );
}
