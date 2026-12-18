// components/dashboard/recent-transfers.tsx

import Link from "next/link";

import { FileText } from "lucide-react";

import type { TransferSummary } from "@/lib/queries/types";

import { formatDate, formatPlural, truncate } from "@/lib/utils";

import { TransferTypeBadge } from "@/components/shared/transfer-type-badge";

type RecentTransfersProps = {
  transfers: TransferSummary[];
};

/**
 * Отображает последние складские акты с переходом к их подробностям.
 */
export function RecentTransfers({
  transfers,
}: RecentTransfersProps) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {/* Заголовок */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">
          Последние акты
        </h2>

        <Link
          href="/transfers"
          className="whitespace-nowrap text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Все акты →
        </Link>
      </div>

      {/* Пустое состояние */}
      {transfers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <FileText className="size-10 text-muted-foreground/50" />

          <p className="mt-3 text-sm font-medium">
            Актов пока нет
          </p>

          <Link
            href="/transfers/new"
            className="mt-2 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Создать первый акт
          </Link>
        </div>
      ) : (
        <div className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {transfers.map((transfer) => {
            const details = [
              formatDate(transfer.occurredAt),
              transfer.driverName,
              transfer.contractor,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <Link
                key={transfer.id}
                href={`/transfers/${transfer.id}`}
                className="flex items-center gap-3 rounded-lg px-1 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
              >
                {/* Тип акта */}
                <div className="shrink-0">
                  <TransferTypeBadge type={transfer.type} />
                </div>

                {/* Информация об акте */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {transfer.documentNumber ?? "Без номера"}
                  </p>

                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {truncate(details, 80)}
                  </p>
                </div>

                {/* Количество позиций */}
                <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">
                  {transfer.linesCount}{" "}
                  {formatPlural(transfer.linesCount, [
                    "позиция",
                    "позиции",
                    "позиций",
                  ])}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}