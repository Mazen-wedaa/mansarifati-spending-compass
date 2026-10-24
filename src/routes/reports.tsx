import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { subDays, subMonths, startOfMonth } from "date-fns";
import { useApp } from "@/store/app-store";
import { averagePerDay, inRange, monthRange, monthlySeries, sum, toKey, totalsByCategory, type DateRange } from "@/lib/finance/analytics";
import { PageHeader } from "@/components/app/PageHeader";
import { MonthlyBars, CategoryDonut, CategoryBars } from "@/components/app/charts";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "التقارير — منصرفاتي" },
      { name: "description", content: "اتجاهات الإنفاق الشهرية وتوزيع التصنيفات." },
      { property: "og:title", content: "التقارير — منصرفاتي" },
      { property: "og:description", content: "اتجاهات الإنفاق الشهرية وتوزيع التصنيفات." },
    ],
  }),
  component: ReportsPage,
});

type P = "month" | "30d" | "3m" | "custom";

function ReportsPage() {
  const { transactions, t, money, categoryById, categoryName } = useApp();
  const now = new Date();
  const [p, setP] = useState<P>("month");
  const [from, setFrom] = useState(toKey(subDays(now, 13)));
  const [to, setTo] = useState(toKey(now));

  const range: DateRange = useMemo(() => {
    if (p === "30d") return { from: toKey(subDays(now, 29)), to: toKey(now) };
    if (p === "3m") return { from: toKey(startOfMonth(subMonths(now, 2))), to: toKey(now) };
    if (p === "custom") return { from: from <= to ? from : to, to: from <= to ? to : from };
    return monthRange(now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, from, to]);

  const txs = transactions.filter((x) => inRange(x, range));
  const total = sum(txs);
  const cats = totalsByCategory(txs);
  const top = cats[0];
  const avg = averagePerDay(total, range);

  const presets: { k: P; l: string }[] = [
    { k: "month", l: t("هذا الشهر", "This month") },
    { k: "30d", l: t("30 يوماً", "30 days") },
    { k: "3m", l: t("3 أشهر", "3 months") },
    { k: "custom", l: t("مخصص", "Custom") },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title={t("التقارير", "Reports")} />
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("الفترة", "Period")}>
        {presets.map((x) => (
          <button key={x.k} aria-pressed={p === x.k} onClick={() => setP(x.k)} className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium", p === x.k ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>
            {x.l}
          </button>
        ))}
      </div>
      {p === "custom" && (
        <div className="grid max-w-md grid-cols-2 gap-2">
          <Input type="date" aria-label={t("من", "From")} value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input type="date" aria-label={t("إلى", "To")} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      )}

      <section className="surface p-5">
        <p className="text-sm leading-relaxed">
          {txs.length === 0 || !top
            ? t("لا توجد مصروفات في هذه الفترة.", "No spending in this period.")
            : t(
                `صرفت ${money(total)} على ${txs.length} عملية، بمتوسط ${money(avg)} في اليوم. أكبر بند كان «${categoryName(categoryById(top.categoryId))}» بنسبة ${Math.round(top.share * 100)}%.`,
                `You spent ${money(total)} across ${txs.length} transactions, averaging ${money(avg)} per day. Your top category was “${categoryName(categoryById(top.categoryId))}” at ${Math.round(top.share * 100)}%.`,
              )}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          {[
            [t("الإجمالي", "Total"), money(total)],
            [t("العمليات", "Count"), String(txs.length)],
            [t("متوسط يومي", "Daily avg"), money(avg)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-muted p-3">
              <p className="text-xs text-muted-foreground">{k}</p>
              <p className="tabular mt-1 text-sm font-bold sm:text-base">{v}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface p-5">
          <h2 className="mb-2 font-semibold">{t("الإنفاق الشهري (6 أشهر)", "Monthly spending (6 months)")}</h2>
          <MonthlyBars data={monthlySeries(transactions, now, 6)} />
        </section>
        <section className="surface p-5">
          <h2 className="mb-2 font-semibold">{t("توزيع التصنيفات", "Category split")}</h2>
          {cats.length ? (
            <>
              <CategoryDonut data={cats} />
              <div className="mt-4"><CategoryBars data={cats} /></div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{t("لا توجد بيانات", "No data")}</p>
          )}
        </section>
      </div>
    </div>
  );
}
