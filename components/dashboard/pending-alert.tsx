// components/dashboard/pending-alert.tsx

import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { formatPlural } from "@/lib/utils";


/**
 * Показывает предупреждение о комплектующих,
 * которые слишком долго ожидают отправки в ремонт.
 */
export function PendingAlert({ count }: { count: number }) {
  if (count === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900 dark:bg-amber-950/40 sm:flex-row sm:items-center">
      <AlertTriangle className="size-5 shrink-0 text-amber-600 dark:text-amber-400" />

      <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
        В коробке более 14 дней:{" "}
        <span className="font-semibold tabular-nums">
          {count}
        </span>{" "}
        {formatPlural(count, ["позиция", "позиции", "позиций"])}.
        Пора отправить в ремонт.
      </p>

      <Link
        href="/inventory?status=IN_REPAIR_BOX"
        className="ml-auto shrink-0 whitespace-nowrap text-sm font-medium text-amber-700 hover:underline dark:text-amber-300"
      >
        Перейти в инвентарь →
      </Link>
    </div>
  );
}