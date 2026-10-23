import { CloudOff, HardDrive, Wifi } from "lucide-react";
import { useOnline } from "@/hooks/use-online";
import { useApp } from "@/store/app-store";
import { cn } from "@/lib/utils";

export function StatusPill({ className }: { className?: string }) {
  const online = useOnline();
  const { t } = useApp();
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        online ? "border-border bg-card text-muted-foreground" : "border-warning/40 bg-warning-soft text-warning",
        className,
      )}
    >
      {online ? <Wifi className="size-3.5" /> : <CloudOff className="size-3.5" />}
      <span>{online ? t("متصل", "Online") : t("غير متصل", "Offline")}</span>
      <span className="mx-0.5 h-3 w-px bg-border" aria-hidden />
      <HardDrive className="size-3.5" />
      <span>{t("محفوظ على الجهاز", "Saved on device")}</span>
    </div>
  );
}
