import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { parseISO, format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { useApp } from "@/store/app-store";
import { formatCompact } from "@/lib/finance/format";
import type { CategoryTotal } from "@/lib/finance/analytics";
import { catColor } from "./CategoryIcon";

function TipBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-card">
      <p className="text-muted-foreground">{label}</p>
      <p className="tabular font-bold">{value}</p>
    </div>
  );
}

export function TrendChart({ data, height = 180 }: { data: { date: string; total: number }[]; height?: number }) {
  const { lang, money } = useApp();
  const loc = lang === "ar" ? ar : enUS;
  return (
    <div dir="ltr" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" minTickGap={24} tickFormatter={(d: string) => format(parseISO(d), "d MMM", { locale: loc })} />
          <YAxis hide />
          <Tooltip
            cursor={{ stroke: "var(--border)" }}
            content={({ active, payload }) =>
              active && payload?.[0] ? (
                <TipBox label={format(parseISO(String(payload[0].payload.date)), "d MMMM", { locale: loc })} value={money(Number(payload[0].value))} />
              ) : null
            }
          />
          <Area type="monotone" dataKey="total" stroke="var(--chart-1)" strokeWidth={2} fill="url(#trendFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyBars({ data, height = 220 }: { data: { month: string; total: number }[]; height?: number }) {
  const { lang, money } = useApp();
  const loc = lang === "ar" ? ar : enUS;
  const last = data.length - 1;
  return (
    <div dir="ltr" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" tickFormatter={(m: string) => format(parseISO(`${m}-01`), "MMM", { locale: loc })} />
          <YAxis tickLine={false} axisLine={false} fontSize={11} width={40} stroke="var(--muted-foreground)" tickFormatter={(v: number) => formatCompact(v, lang)} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) =>
              active && payload?.[0] ? (
                <TipBox label={format(parseISO(`${payload[0].payload.month}-01`), "MMMM yyyy", { locale: loc })} value={money(Number(payload[0].value))} />
              ) : null
            }
          />
          <Bar dataKey="total" radius={[8, 8, 0, 0]} maxBarSize={44}>
            {data.map((_, i) => (
              <Cell key={i} fill={i === last ? "var(--chart-1)" : "color-mix(in oklab, var(--chart-1) 35%, transparent)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({ data, height = 200 }: { data: CategoryTotal[]; height?: number }) {
  const { categoryById, categoryName, money } = useApp();
  return (
    <div dir="ltr" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="total" nameKey="categoryId" innerRadius="62%" outerRadius="95%" paddingAngle={2} stroke="none">
            {data.map((d) => (
              <Cell key={d.categoryId} fill={catColor(categoryById(d.categoryId).color)} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) =>
              active && payload?.[0] ? (
                <TipBox label={categoryName(categoryById(String(payload[0].payload.categoryId)))} value={money(Number(payload[0].value))} />
              ) : null
            }
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBars({ data, limit }: { data: CategoryTotal[]; limit?: number }) {
  const { categoryById, categoryName, money } = useApp();
  const rows = limit ? data.slice(0, limit) : data;
  return (
    <ul className="space-y-3">
      {rows.map((d) => {
        const c = categoryById(d.categoryId);
        return (
          <li key={d.categoryId}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-medium">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: catColor(c.color) }} aria-hidden />
                {categoryName(c)}
              </span>
              <span className="tabular text-muted-foreground">
                {money(d.total)} · {Math.round(d.share * 100)}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full" style={{ width: `${Math.max(d.share * 100, 2)}%`, backgroundColor: catColor(c.color) }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
