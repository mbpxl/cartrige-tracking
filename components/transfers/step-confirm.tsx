'use client';

import { formatDate } from '@/lib/utils';
import type { TransferType } from '@/app/generated/prisma/enums';
import type { PartItemListItem } from '@/lib/queries/types';
import { CategoryBadge } from '@/components/shared/category-badge';
import { ConditionBadge } from '@/components/shared/condition-badge';
import { TransferTypeBadge } from '@/components/shared/transfer-type-badge';

type StepConfirmProps = {
  type: TransferType;
  occurredAt: string;
  driverName: string;
  contractor: string;
  documentNumber: string;
  notes: string;
  items: PartItemListItem[];
  error: string | null;
};

/**
 * Третий шаг мастера: проверка реквизитов и выбранных позиций перед созданием акта.
 */
export function StepConfirm({
  type,
  occurredAt,
  driverName,
  contractor,
  documentNumber,
  notes,
  items,
  error,
}: StepConfirmProps) {
  const date = occurredAt
    ? formatDate(new Date(`${occurredAt}T12:00:00`))
    : '—';

  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold">
        Шаг 3. Подтверждение
      </h2>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
        >
          {error}
        </div>
      )}

      <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">Тип акта</span>
          <TransferTypeBadge type={type} />
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Дата</span>
          <span className="font-medium">{date}</span>
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Водитель</span>
          <span className="font-medium">{driverName || '—'}</span>
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Контрагент</span>
          <span className="font-medium">{contractor || '—'}</span>
        </div>

        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Номер документа</span>
          <span className="font-medium">{documentNumber || '—'}</span>
        </div>

        <div className="space-y-1 text-sm">
          <span className="text-muted-foreground">Примечание</span>
          <p className="whitespace-pre-wrap break-words">
            {notes || '—'}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <h3 className="mb-3 text-sm font-semibold">
          Позиции ({items.length})
        </h3>

        <div className="hidden overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 sm:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-xs text-muted-foreground dark:bg-zinc-900">
              <tr>
                <th className="px-3 py-3 font-medium">Модель</th>
                <th className="px-3 py-3 font-medium">Категория</th>
                <th className="px-3 py-3 font-medium">Состояние</th>
                <th className="px-3 py-3 font-medium">Серийный номер</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-3 font-medium">
                    {item.model.name}
                  </td>
                  <td className="px-3 py-3">
                    <CategoryBadge category={item.model.category} />
                  </td>
                  <td className="px-3 py-3">
                    <ConditionBadge condition={item.condition} />
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-muted-foreground">
                    {item.serialNumber || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-2 sm:hidden">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
            >
              <p className="text-sm font-medium">{item.model.name}</p>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <CategoryBadge category={item.model.category} />
                <ConditionBadge condition={item.condition} />
              </div>

              <p className="mt-2 text-xs text-muted-foreground">
                Серийный номер:{' '}
                <span className="font-mono">
                  {item.serialNumber || '—'}
                </span>
              </p>
            </div>
          ))}
        </div>
      </div>

      {type === 'WRITE_OFF' && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
        >
          <p className="font-semibold">Внимание: списание необратимо.</p>
          <p className="mt-1">
            Позиции будут переведены в статус «Списана» и не смогут вернуться
            в оборот.
          </p>
        </div>
      )}
    </section>
  );
}