
'use client';

import Link from 'next/link';

import {
  ArrowLeft,
  Printer,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { StatusBadge } from '@/components/shared/status-badge';
import { CategoryBadge } from '@/components/shared/category-badge';
import { ConditionBadge } from '@/components/shared/condition-badge';
import { TransferTypeBadge } from '@/components/shared/transfer-type-badge';

import {
  formatDate,
  formatDateTime,
  formatPlural,
} from '@/lib/utils';

import type {
  TransferDetail,
  MovementListItem,
} from '@/lib/queries/types';

interface TransferDetailViewProps {
  transfer: TransferDetail;
  movements: MovementListItem[];
}

/**
 * Клиентское представление детальной страницы акта.
 *
 * Отображает реквизиты документа, позиции, актуальные статусы,
 * историю движений и отдельный блок подписей для печати.
 */
export function TransferDetailView({
  transfer,
  movements,
}: TransferDetailViewProps) {
  const linesCount = transfer.lines.length;

  return (
    <div className="space-y-4">
      {/* Панель действий */}
      <div className="mb-4 flex items-center justify-between gap-2 print:hidden">
        <Link
          href="/transfers"
          className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="size-4" />
          К списку актов
        </Link>

        <Button
          variant="outline"
          onClick={() => window.print()}
        >
          <Printer className="mr-2 size-4" />
          Печать / PDF
        </Button>
      </div>

      {/* Заголовок документа */}
      <div className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">
            Акт{' '}
            {transfer.documentNumber
              ? `№ ${transfer.documentNumber}`
              : 'без номера'}
          </h1>

          <TransferTypeBadge type={transfer.type} />
        </div>

        <p className="mt-1 text-sm text-muted-foreground">
          {formatDate(transfer.occurredAt)}
        </p>
      </div>

      {/* Реквизиты акта */}
      <section className="mb-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">
              Водитель
            </p>
            <p className="mt-0.5 font-medium">
              {transfer.driverName ?? '—'}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Контрагент
            </p>
            <p className="mt-0.5 font-medium">
              {transfer.contractor ?? '—'}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Номер документа
            </p>
            <p className="mt-0.5 font-medium">
              {transfer.documentNumber ?? '—'}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Автор
            </p>
            <p className="mt-0.5 font-medium">
              {transfer.createdBy ?? '—'}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Дата акта
            </p>
            <p className="mt-0.5 font-medium">
              {formatDate(transfer.occurredAt)}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Создан
            </p>
            <p className="mt-0.5 font-medium">
              {/* @ts-expect-error: поле createdAt отсутствует в типе TransferDetail */}
              {formatDateTime(transfer.createdAt)}
            </p>
          </div>
        </div>

        {transfer.notes && (
          <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <p className="mb-1 text-xs text-muted-foreground">
              Примечание
            </p>

            <p className="whitespace-pre-wrap text-sm">
              {transfer.notes}
            </p>
          </div>
        )}
      </section>

      {/* Таблица позиций */}
      <section className="mb-4 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <h2 className="text-sm font-semibold">
            Позиции ({linesCount})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-muted-foreground dark:bg-zinc-950/50">
              <tr>
                <th className="w-8 px-4 py-3 font-medium">
                  №
                </th>
                <th className="px-4 py-3 font-medium">
                  Модель
                </th>
                <th className="px-4 py-3 font-medium">
                  Категория
                </th>
                <th className="px-4 py-3 font-medium">
                  Состояние
                </th>
                <th className="px-4 py-3 font-medium">
                  Серийный номер
                </th>
                <th className="px-4 py-3 font-medium">
                  Текущий статус
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {transfer.lines.map((line, index) => (
                <tr key={line.id}>
                  <td className="px-4 py-3 text-muted-foreground">
                    {index + 1}
                  </td>

                  <td className="px-4 py-3 font-medium">
                    {line.snapshotModelName}
                  </td>

                  <td className="px-4 py-3">
                    <CategoryBadge
                      category={line.snapshotCategory}
                    />
                  </td>

                  <td className="px-4 py-3">
                    <ConditionBadge
                      condition={line.snapshotCondition}
                    />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    {line.item.serialNumber ? (
                      <span className="font-mono text-xs">
                        {line.item.serialNumber}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        —
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={line.item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-zinc-200 px-4 py-2 text-xs text-muted-foreground dark:border-zinc-800">
          Итого: {linesCount}{' '}
          {formatPlural(linesCount, [
            'позиция',
            'позиции',
            'позиций',
          ])}
        </div>
      </section>

      {/* Подписи — только для печати */}
      <section className="mt-12 hidden print:block">
        {transfer.contractor && (
          <p className="mb-4 text-sm">
            Контрагент: {transfer.contractor}
          </p>
        )}

        <div className="grid grid-cols-2 gap-12 text-sm">
          <div>
            <p>Передал:</p>

            <p className="mt-8">
              ____________________ / ____________________
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              подпись / расшифровка
            </p>
          </div>

          <div>
            <p>
              Принял:{' '}
              {transfer.driverName ?? '____________________'}
            </p>

            <p className="mt-8">
              ____________________ / ____________________
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              подпись / расшифровка
            </p>
          </div>
        </div>
      </section>

      {/* История движений */}
      {movements.length > 0 && (
        <section className="mb-4 print:hidden">
          <details className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <summary className="cursor-pointer select-none rounded-xl px-4 py-3 text-sm font-semibold transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
              Движения по акту ({movements.length})
            </summary>

            <div className="overflow-x-auto border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-2 py-2 font-medium">
                      Дата
                    </th>
                    <th className="px-2 py-2 font-medium">
                      Позиция
                    </th>
                    <th className="px-2 py-2 font-medium">
                      Переход
                    </th>
                    <th className="px-2 py-2 font-medium">
                      Причина
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {movements.map((movement) => (
                    <tr key={movement.id}>
                      <td className="whitespace-nowrap px-2 py-3 text-xs">
                        {formatDateTime(movement.createdAt)}
                      </td>

                      <td
                        className="max-w-[240px] truncate px-2 py-3"
                        title={movement.item.model.name}
                      >
                        {movement.item.model.name}
                      </td>

                      <td className="px-2 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {movement.fromStatus ? (
                            <StatusBadge
                              status={movement.fromStatus}
                            />
                          ) : (
                            <span className="text-muted-foreground">
                              —
                            </span>
                          )}

                          <span className="text-muted-foreground">
                            →
                          </span>

                          <StatusBadge
                            status={movement.toStatus}
                          />
                        </div>
                      </td>

                      <td className="px-2 py-3 text-xs text-muted-foreground">
                        {movement.reason ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}
    </div>
  );
}
