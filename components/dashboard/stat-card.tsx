// components/dashboard/stat-card.tsx

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type StatCardProps = {
  title: string;
  value: number;
  description?: string;
  icon: LucideIcon;
  accent: "emerald" | "amber" | "sky" | "zinc";
  href?: string;
};

const ACCENT_STYLES: Record<
  StatCardProps["accent"],
  string
> = {
  emerald:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400",
  amber:
    "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400",
  sky:
    "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400",
  zinc:
    "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

/**
 * Карточка со складским показателем и ссылкой на соответствующий список.
 */
export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent,
  href,
}: StatCardProps) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">
          {title}
        </p>

        <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
          {value.toLocaleString("ru-RU")}
        </p>

        {description && (
          <p className="mt-1 text-xs text-muted-foreground">
            {description}
          </p>
        )}
      </div>

      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          ACCENT_STYLES[accent],
        )}
      >
        <Icon className="size-5" />
      </div>
    </div>
  );

  const className =
    "block rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-colors dark:border-zinc-800 dark:bg-zinc-900";

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          className,
          "hover:border-indigo-300 dark:hover:border-indigo-700",
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={className}>
      {content}
    </div>
  );
}