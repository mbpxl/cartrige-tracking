// components/dashboard/quick-actions.tsx

import Link from "next/link";

import {
  Send,
  PackageCheck,
  Trash2,
  Package,
  type LucideIcon,
} from "lucide-react";

type QuickAction = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: "Отправить в ремонт",
    href: "/transfers/new?type=TO_REPAIR",
    icon: Send,
  },
  {
    label: "Поступление из ремонта",
    href: "/transfers/new?type=FROM_REPAIR",
    icon: PackageCheck,
  },
  {
    label: "Списать",
    href: "/transfers/new?type=WRITE_OFF",
    icon: Trash2,
  },
  {
    label: "Инвентарь",
    href: "/inventory",
    icon: Package,
  },
];

/**
 * Карточка быстрых действий для основных складских операций.
 */
export function QuickActions() {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-base font-semibold tracking-tight">
        Быстрые действия
      </h2>

      <nav className="mt-3 space-y-1">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <Icon className="size-4 shrink-0 text-muted-foreground" />
              <span>{action.label}</span>
            </Link>
          );
        })}
      </nav>
    </section>
  );
}