import { Link } from "@tanstack/react-router";
import { BarChart3, Home, LayoutGrid, ListOrdered, Plus, Settings, Wallet, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useApp } from "@/store/app-store";
import { Button } from "@/components/ui/button";
import { StatusPill } from "./StatusPill";
import { AddExpenseDialog } from "./AddExpenseDialog";
import { TransactionDetailSheet } from "./TransactionDetailSheet";
import { useOnline } from "@/hooks/use-online";

type NavTo = "/" | "/transactions" | "/categories" | "/reports" | "/settings";
const NAV: { to: NavTo; icon: LucideIcon; ar: string; en: string }[] = [
  { to: "/", icon: Home, ar: "الرئيسية", en: "Home" },
  { to: "/transactions", icon: ListOrdered, ar: "العمليات", en: "Transactions" },
  { to: "/categories", icon: LayoutGrid, ar: "التصنيفات", en: "Categories" },
  { to: "/reports", icon: BarChart3, ar: "التقارير", en: "Reports" },
  { to: "/settings", icon: Settings, ar: "الإعدادات", en: "Settings" },
];

function Brand() {
  const { t } = useApp();
  return (
    <div className="flex items-center gap-2.5">
      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Wallet className="size-5" />
      </span>
      <div className="leading-tight">
        <p className="text-base font-bold">{t("منصرفاتي", "Mansarifati")}</p>
        <p className="text-[11px] text-muted-foreground">{t("مصروفاتك بوضوح", "Your spending, clearly")}</p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, openAdd, ready, persistError } = useApp();
  const online = useOnline();

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop side nav */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-60 flex-col border-e bg-sidebar px-4 py-6 lg:flex">
        <Brand />
        <Button className="mt-8 h-11 justify-start gap-2 rounded-xl" onClick={() => openAdd("manual")}>
          <Plus className="size-4" />
          {t("إضافة مصروف", "Add expense")}
        </Button>
        <nav className="mt-6 flex flex-col gap-1" aria-label={t("التنقل الرئيسي", "Main navigation")}>
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground"
            >
              <n.icon className="size-[18px]" />
              {t(n.ar, n.en)}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-xl border bg-card p-3 text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">{t("يعمل بدون إنترنت", "Works offline")}</p>
          <p className="mt-1 leading-relaxed">
            {t("بياناتك محفوظة على هذا الجهاز فقط. المزامنة السحابية غير مفعّلة.", "Your data stays on this device. Cloud sync is not enabled.")}
          </p>
        </div>
      </aside>

      <div className="lg:ps-60">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur lg:px-8">
          <div className="lg:hidden">
            <Brand />
          </div>
          <StatusPill className="hidden sm:inline-flex lg:ms-auto" />
          <span
            className={`size-2.5 rounded-full sm:hidden ${online ? "bg-success" : "bg-warning"}`}
            aria-label={online ? t("متصل", "Online") : t("غير متصل", "Offline")}
            role="img"
          />
        </header>

        {!online && (
          <div className="border-b bg-warning-soft px-4 py-2 text-center text-xs font-medium text-warning lg:px-8">
            {t("أنت غير متصل. يمكنك الإضافة والتعديل كالمعتاد — كل شيء محفوظ على جهازك.", "You're offline. Keep adding and editing — everything is saved on your device.")}
          </div>
        )}
        {persistError && (
          <div className="border-b bg-destructive/10 px-4 py-2 text-center text-xs font-medium text-destructive">
            {t("تعذّر الحفظ على الجهاز. قد تكون مساحة التخزين ممتلئة.", "Couldn't save on this device. Storage may be full.")}
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 lg:px-8 lg:pb-12">
          {ready ? children : <ShellSkeleton />}
        </main>
      </div>

      {/* Mobile FAB */}
      <Button
        size="icon"
        aria-label={t("إضافة مصروف", "Add expense")}
        onClick={() => openAdd("manual")}
        className="fixed bottom-20 end-4 z-30 size-14 rounded-2xl shadow-float lg:hidden"
      >
        <Plus className="size-6" />
      </Button>

      {/* Mobile bottom nav */}
      <nav
        aria-label={t("التنقل الرئيسي", "Main navigation")}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: n.to === "/" }}
            className="group flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground data-[status=active]:text-primary"
          >
            <span className="flex h-7 w-12 items-center justify-center rounded-full transition-colors group-data-[status=active]:bg-primary-soft">
              <n.icon className="size-5" />
            </span>
            {t(n.ar, n.en)}
          </Link>
        ))}
      </nav>

      <AddExpenseDialog />
      <TransactionDetailSheet />
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-56 animate-pulse rounded-2xl bg-muted" />
        <div className="h-56 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
