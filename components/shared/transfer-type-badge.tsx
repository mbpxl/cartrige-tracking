// components/shared/transfer-type-badge.tsx

import type { TransferType } from "@/app/generated/prisma/enums";
import { cn } from "@/lib/utils";

const LABEL_MAP: Record<TransferType, string> = {
  TO_REPAIR: "Отправка в ремонт",
  FROM_REPAIR: "Поступление из ремонта",
  WRITE_OFF: "Списание",
  ADJUST: "Корректировка",
};

const COLOR_MAP: Record<TransferType, string> = {
  TO_REPAIR:
    "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900",
  FROM_REPAIR:
    "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
  WRITE_OFF:
    "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900",
  ADJUST:
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900",
};

type TransferTypeBadgeProps = {
  type: TransferType;
  className?: string;
};

/**
 * Отображает цветной бейдж типа складского акта.
 */
export function TransferTypeBadge({
  type,
  className,
}: TransferTypeBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium",
        COLOR_MAP[type],
        className,
      )}
    >
      {LABEL_MAP[type]}
    </span>
  );
}