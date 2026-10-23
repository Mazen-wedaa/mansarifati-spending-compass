import {
  Bus,
  CircleEllipsis,
  Coffee,
  Fuel,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Users,
  UtensilsCrossed,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Category, CategoryColor, CategoryIconName } from "@/lib/finance/types";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<CategoryIconName, LucideIcon> = {
  ShoppingBasket,
  Bus,
  Receipt,
  HeartPulse,
  GraduationCap,
  UtensilsCrossed,
  ShoppingBag,
  Users,
  CircleEllipsis,
  Fuel,
  Home,
  Smartphone,
  Gift,
  Coffee,
  Wrench,
  Plane,
};

export const catColor = (c: CategoryColor) => `var(--cat-${c})`;
export const catSoft = (c: CategoryColor) => `color-mix(in oklab, var(--cat-${c}) 14%, transparent)`;

export function CategoryIcon({ category, size = "md" }: { category: Pick<Category, "icon" | "color">; size?: "sm" | "md" | "lg" }) {
  const Icon = CATEGORY_ICONS[category.icon] ?? CircleEllipsis;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl",
        size === "sm" && "size-8",
        size === "md" && "size-10",
        size === "lg" && "size-12 rounded-2xl",
      )}
      style={{ backgroundColor: catSoft(category.color), color: catColor(category.color) }}
    >
      <Icon className={size === "lg" ? "size-6" : size === "sm" ? "size-4" : "size-5"} strokeWidth={1.9} />
    </span>
  );
}
