// components/shared/condition-badge.tsx

import type { PartCondition } from "@/app/generated/prisma/enums";
import { cn } from "@/lib/utils";

const LABEL_MAP: Record<PartCondition, string> = {
  NEW: "Новая",
  REFILLED: "Заправленная",
  USED: "Б/у",
};

const COLOR_MAP: Record<PartCondition, string> = {
  NEW: "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-900",
  REFILLED:
    "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
  USED: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/60 dark:text-zinc-300 dark:border-zinc-700",
};

type ConditionBadgeProps = {
  condition: PartCondition;
  className?: string;
};

/**
 * Отображает цветной бейдж состояния комплектующего.
 */
export function ConditionBadge({
  condition,
  className,
}: ConditionBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium",
        COLOR_MAP[condition],
        className,
      )}
    >
      {LABEL_MAP[condition]}
    </span>
  );
}