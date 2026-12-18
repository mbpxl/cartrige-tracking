"use client";

// components/layout/sidebar.tsx

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  Boxes,
  Package,
  ArrowLeftRight,
  History as HistoryIcon,
  Settings,
  Printer,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Тип одного пункта навигации.
 */
export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/**
 * Общий список пунктов навигации приложения.
 * Используется как в десктопном Sidebar, так и в мобильном Header.
 */
export const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Дашборд",
    icon: LayoutDashboard,
  },
  {
    href: "/models",
    label: "Модели",
    icon: Boxes,
  },
  {
    href: "/inventory",
    label: "Инвентарь",
    icon: Package,
  },
  {
    href: "/transfers",
    label: "Акты",
    icon: ArrowLeftRight,
  },
  {
    href: "/history",
    label: "История",
    icon: HistoryIcon,
  },
  {
    href: "/settings",
    label: "Настройки",
    icon: Settings,
  },
];

/**
 * Проверяет, соответствует ли текущий URL пункту навигации.
 */
function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Боковая навигационная панель для десктопной версии приложения.
 */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="print:hidden sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 md:flex">
      {/* Логотип */}
      <Link
        href="/"
        className="flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200 px-5 dark:border-zinc-800"
      >
        <div className="flex size-9 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
          <Printer className="size-5" />
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight">
            Toner Tracking
          </p>
          <p className="text-xs text-muted-foreground">
            Учёт картриджей
          </p>
        </div>
      </Link>

      {/* Навигация */}
      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = isActivePath(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-zinc-100 text-foreground dark:bg-zinc-800"
                  : "text-muted-foreground hover:bg-zinc-100 hover:text-foreground dark:hover:bg-zinc-800/60",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Футер */}
      <div className="border-t border-zinc-200 px-3 py-3 dark:border-zinc-800">
        <p className="text-xs text-muted-foreground">
          Toner Tracking · v0.1.0
        </p>
      </div>
    </aside>
  );
}