// components/shared/status-badge.tsx

import type { PartStatus } from "@/app/generated/prisma/enums";
import { cn } from "@/lib/utils";

const LABEL_MAP: Record<PartStatus, string> = {
  ON_SHELF: "На стеллаже",
  IN_REPAIR_BOX: "В коробке",
  IN_REPAIR: "В ремонте",
  WRITTEN_OFF: "Списана",
};

const COLOR_MAP: Record<PartStatus, string> = {
  ON_SHELF:
    "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
  IN_REPAIR_BOX:
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900",
  IN_REPAIR:
    "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900",
  WRITTEN_OFF:
    "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/60 dark:text-zinc-300 dark:border-zinc-700",
};

type StatusBadgeProps = {
  status: PartStatus;
  className?: string;
};

/**
 * Отображает цветной бейдж текущего статуса комплектующего.
 */
export function StatusBadge({
  status,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium",
        COLOR_MAP[status],
        className,
      )}
    >
      {LABEL_MAP[status]}
    </span>
  );
}