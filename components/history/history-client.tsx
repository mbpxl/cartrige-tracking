
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  Filter,
  History,
  SearchX,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { StatusBadge } from '@/components/shared/status-badge';
import { CategoryBadge } from '@/components/shared/category-badge';
import { ConditionBadge } from '@/components/shared/condition-badge';
import { TransferTypeBadge } from '@/components/shared/transfer-type-badge';

import {
  formatDateTime,
  truncate,
} from '@/lib/utils';

import type {
  MovementListItem,
  PartModelSummary,
} from '@/lib/queries/types';

import type {
  PartStatus,
} from '@/app/generated/prisma/enums';

interface HistoryFilters {
  from?: string;
  to?: string;
  modelId?: string;
  status?: PartStatus;
  cursor?: string;
}

interface HistoryClientProps {
  movements: MovementListItem[];
  nextCursor: string | null;
  models: PartModelSummary[];
  filters: HistoryFilters;
}

/**
 * Клиентский компонент истории движений.
 *
 * Обеспечивает фильтрацию по датам, модели и статусу,
 * навигацию по страницам, отображение таблицы
 * и мобильных карточек.
 */
export function HistoryClient({
  movements,
  nextCursor,
  models,
  filters,
}: HistoryClientProps) {
  const router = useRouter();

  const [fromValue, setFromValue] = useState(filters.from ?? '');
  const [toValue, setToValue] = useState(filters.to ?? '');
  const [modelValue, setModelValue] = useState(
    filters.modelId ?? '',
  );
  const [statusValue, setStatusValue] = useState(
    filters.status ?? '',
  );

  useEffect(() => {
    setFromValue(filters.from ?? '');
    setToValue(filters.to ?? '');
    setModelValue(filters.modelId ?? '');
    setStatusValue(filters.status ?? '');
  }, [
    filters.from,
    filters.to,
    filters.modelId,
    filters.status,
  ]);

  /**
   * Формирует URL истории с указанными фильтрами.
   */
  function buildUrl(next: HistoryFilters): string {
    const params = new URLSearchParams();

    if (next.from) params.set('from', next.from);
    if (next.to) params.set('to', next.to);
    if (next.modelId) params.set('modelId', next.modelId);
    if (next.status) params.set('status', next.status);
    if (next.cursor) params.set('cursor', next.cursor);

    const query = params.toString();

    return query ? `/history?${query}` : '/history';
  }

  /**
   * Применяет фильтры и выполняет переход по URL.
   *
   * При изменении фильтров курсор сбрасывается,
   * если он не был передан явно.
   */
  function applyFilters(
    partial: Partial<HistoryFilters>,
    opts?: { keepCursor?: boolean },
  ) {
    const next = { ...filters, ...partial };

    if (!opts?.keepCursor && !('cursor' in partial)) {
      next.cursor = undefined;
    }

    router.push(buildUrl(next));
  }

  /**
   * Сбрасывает фильтры и возвращает пользователя
   * к началу истории движений.
   */
  function resetFilters() {
    router.push('/history');
  }

  /**
   * Обрабатывает применение фильтров.
   */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    applyFilters({
      from: fromValue || undefined,
      to: toValue || undefined,
      modelId: modelValue || undefined,
      status: statusValue
        ? (statusValue as PartStatus)
        : undefined,
    });
  }

  const hasActiveFilters = Boolean(
    filters.from ||
    filters.to ||
    filters.modelId ||
    filters.status,
  );

  return (
    <div>
      {/* Форма фильтрации */}
      <form
        onSubmit={handleSubmit}
        className="mb-4 flex flex-wrap items-center gap-2"
      >
        <input
          type="date"
          value={fromValue}
          onChange={(event) => setFromValue(event.target.value)}
          aria-label="Дата от"
          className="h-9 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        />

        <input
          type="date"
          value={toValue}
          onChange={(event) => setToValue(event.target.value)}
          aria-label="Дата до"
          className="h-9 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        />

        <label htmlFor="history-model" className="sr-only">
          Модель
        </label>

        <select
          id="history-model"
          value={modelValue}
          onChange={(event) => setModelValue(event.target.value)}
          className="h-9 max-w-[220px] rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <option value="">Все модели</option>

          {models.map((model) => (
            <option key={model.id} value={model.id}>
              {model.name}
            </option>
          ))}
        </select>

        <label htmlFor="history-status" className="sr-only">
          Статус
        </label>

        <select
          id="history-status"
          value={statusValue}
          onChange={(event) => setStatusValue(event.target.value)}
          className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <option value="">Все статусы</option>
          <option value="ON_SHELF">На стеллаже</option>
          <option value="IN_REPAIR_BOX">В коробке</option>
          <option value="IN_REPAIR">В ремонте</option>
          <option value="WRITTEN_OFF">Списана</option>
        </select>

        <Button type="submit" size="sm">
          <Filter className="mr-1.5 size-4" />
          Применить
        </Button>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
          >
            Сбросить
          </Button>
        )}
      </form>

      {/* Счётчик и пагинация */}
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground">
          Показано {movements.length}
          {nextCursor && ' из большего количества'}
        </span>

        {filters.cursor && (
          <button
            type="button"
            onClick={() =>
              applyFilters(
                { cursor: undefined },
                { keepCursor: true },
              )
            }
            className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
          >
            ← В начало
          </button>
        )}

        {nextCursor && (
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() =>
              applyFilters(
                { cursor: nextCursor },
                { keepCursor: true },
              )
            }
          >
            Показать ещё
          </Button>
        )}
      </div>

      {/* Пустое состояние */}
      {movements.length === 0 ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-white px-4 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          {hasActiveFilters ? (
            <>
              <SearchX className="mb-4 size-10 text-muted-foreground" />

              <h2 className="text-base font-semibold">
                Движений не найдено
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Попробуйте изменить фильтры
              </p>

              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={resetFilters}
              >
                Сбросить фильтры
              </Button>
            </>
          ) : (
            <>
              <History className="mb-4 size-10 text-muted-foreground" />

              <h2 className="text-base font-semibold">
                Журнал пуст
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Здесь появятся все изменения статусов позиций
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Desktop: таблица истории */}
          <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-muted-foreground dark:bg-zinc-950/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      Дата
                    </th>
                    <th className="px-4 py-3 font-medium">
                      Позиция
                    </th>
                    <th className="px-4 py-3 font-medium">
                      Переход
                    </th>
                    <th className="px-4 py-3 font-medium">
                      Причина
                    </th>
                    <th className="px-4 py-3 font-medium">
                      Акт
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {movements.map((movement) => (
                    <tr
                      key={movement.id}
                      className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-xs">
                        {formatDateTime(movement.createdAt)}
                      </td>

                      <td className="max-w-[260px] px-4 py-3">
                        <p
                          className="truncate font-medium"
                          title={movement.item.model.name}
                        >
                          {movement.item.model.name}
                        </p>

                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <CategoryBadge
                            category={movement.item.model.category}
                          />

                          <ConditionBadge
                            condition={movement.item.condition}
                          />
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {movement.fromStatus ? (
                            <StatusBadge
                              status={movement.fromStatus}
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground">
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

                      <td
                        className="max-w-[220px] px-4 py-3 text-xs text-muted-foreground"
                        title={movement.reason ?? undefined}
                      >
                        {movement.reason
                          ? truncate(movement.reason, 40)
                          : '—'}
                      </td>

                      <td className="px-4 py-3">
                        {movement.transfer ? (
                          <Link
                            href={`/transfers/${movement.transfer.id}`}
                            className="inline-flex items-center gap-1.5 text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            <TransferTypeBadge
                              type={movement.transfer.type}
                            />

                            <span className="text-xs">
                              {movement.transfer.documentNumber ??
                                'без номера'}
                            </span>
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile: карточки истории */}
          <div className="space-y-3 md:hidden">
            {movements.map((movement) => (
              <div
                key={movement.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">
                    {movement.item.model.name}
                  </p>

                  <span className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDateTime(movement.createdAt)}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <CategoryBadge
                    category={movement.item.model.category}
                  />

                  <ConditionBadge
                    condition={movement.item.condition}
                  />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {movement.fromStatus ? (
                    <StatusBadge status={movement.fromStatus} />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      —
                    </span>
                  )}

                  <span className="text-muted-foreground">
                    →
                  </span>

                  <StatusBadge status={movement.toStatus} />
                </div>

                <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
                  {movement.reason ?? '—'}
                </p>

                {movement.transfer && (
                  <Link
                    href={`/transfers/${movement.transfer.id}`}
                    className="mt-2 inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Акт: {movement.transfer.documentNumber ?? 'без номера'}
                    <span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
