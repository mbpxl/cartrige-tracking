
'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  FileText,
  Filter,
  Plus,
  SearchX,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TransferTypeBadge } from '@/components/shared/transfer-type-badge';

import { formatDate } from '@/lib/utils';

import type { TransferListItem } from '@/lib/queries/types';
import type { TransferType } from '@/app/generated/prisma/enums';

interface TransfersClientProps {
  transfers: TransferListItem[];
  nextCursor: string | null;
  filters: {
    type?: TransferType;
    from?: string;
    to?: string;
    contractor?: string;
    search?: string;
    cursor?: string;
  };
}

/**
 * Клиентский компонент списка актов.
 *
 * Обеспечивает фильтрацию, поиск, переходы по страницам,
 * отображение таблицы и мобильных карточек.
 */
export function TransfersClient({
  transfers,
  nextCursor,
  filters,
}: TransfersClientProps) {
  const router = useRouter();

  const [typeValue, setTypeValue] = useState<TransferType | ''>(
    filters.type ?? '',
  );
  const [fromValue, setFromValue] = useState(filters.from ?? '');
  const [toValue, setToValue] = useState(filters.to ?? '');
  const [contractorValue, setContractorValue] = useState(
    filters.contractor ?? '',
  );
  const [searchValue, setSearchValue] = useState(filters.search ?? '');

  useEffect(() => {
    setTypeValue(filters.type ?? '');
    setFromValue(filters.from ?? '');
    setToValue(filters.to ?? '');
    setContractorValue(filters.contractor ?? '');
    setSearchValue(filters.search ?? '');
  }, [
    filters.type,
    filters.from,
    filters.to,
    filters.contractor,
    filters.search,
  ]);

  /**
   * Формирует URL списка актов с заданными фильтрами.
   */
  function buildUrl(next: typeof filters): string {
    const params = new URLSearchParams();

    if (next.type) params.set('type', next.type);
    if (next.from) params.set('from', next.from);
    if (next.to) params.set('to', next.to);
    if (next.contractor) params.set('contractor', next.contractor);
    if (next.search) params.set('search', next.search);
    if (next.cursor) params.set('cursor', next.cursor);

    const query = params.toString();

    return query ? `/transfers?${query}` : '/transfers';
  }

  /**
   * Применяет изменения фильтров и выполняет навигацию.
   * По умолчанию сбрасывает курсор при изменении фильтров.
   */
  function applyFilters(
    partial: Partial<typeof filters>,
    opts?: { keepCursor?: boolean },
  ) {
    const next = { ...filters, ...partial };

    if (!opts?.keepCursor && !('cursor' in partial)) {
      next.cursor = undefined;
    }

    router.push(buildUrl(next));
  }

  /**
   * Полностью сбрасывает фильтры.
   */
  function resetFilters() {
    router.push('/transfers');
  }

  /**
   * Обрабатывает отправку формы фильтрации.
   */
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    applyFilters({
      type: typeValue || undefined,
      from: fromValue || undefined,
      to: toValue || undefined,
      contractor: contractorValue.trim() || undefined,
      search: searchValue.trim() || undefined,
    });
  }

  const hasActiveFilters = Boolean(
    filters.type ||
    filters.from ||
    filters.to ||
    filters.contractor ||
    filters.search,
  );

  return (
    <div className="space-y-4">
      {/* Панель фильтров и создания акта */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-wrap items-center gap-2"
        >
          <label htmlFor="transfer-type" className="sr-only">
            Тип акта
          </label>

          <select
            id="transfer-type"
            value={typeValue}
            onChange={(event) =>
              setTypeValue(event.target.value as TransferType | '')
            }
            className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <option value="">Все типы</option>
            <option value="TO_REPAIR">Отправка в ремонт</option>
            <option value="FROM_REPAIR">Поступление из ремонта</option>
            <option value="WRITE_OFF">Списание</option>
            <option value="ADJUST">Корректировка</option>
          </select>

          <label htmlFor="transfer-from" className="sr-only">
            Дата от
          </label>
          <Input
            id="transfer-from"
            type="date"
            aria-label="Дата от"
            value={fromValue}
            onChange={(event) => setFromValue(event.target.value)}
            className="w-auto min-w-0"
          />

          <label htmlFor="transfer-to" className="sr-only">
            Дата до
          </label>
          <Input
            id="transfer-to"
            type="date"
            aria-label="Дата до"
            value={toValue}
            onChange={(event) => setToValue(event.target.value)}
            className="w-auto min-w-0"
          />

          <Input
            placeholder="Контрагент"
            aria-label="Контрагент"
            value={contractorValue}
            onChange={(event) => setContractorValue(event.target.value)}
            className="max-w-[180px]"
          />

          <Input
            placeholder="Номер, водитель, контрагент"
            aria-label="Поиск актов"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            className="max-w-[220px]"
          />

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

        <Button
          size="sm"
          className="shrink-0 bg-indigo-600 text-white hover:bg-indigo-500"
          render={<Link href="/transfers/new" />}
        >
          <Plus className="mr-1.5 size-4" />
          Новый акт
        </Button>
      </div>

      {/* Счётчик и пагинация */}
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground">
          Показано {transfers.length}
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
      {transfers.length === 0 ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-white px-4 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          {hasActiveFilters ? (
            <>
              <SearchX className="mb-4 size-10 text-muted-foreground" />

              <h2 className="text-base font-semibold">
                Актов не найдено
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
              <FileText className="mb-4 size-10 text-muted-foreground" />

              <h2 className="text-base font-semibold">
                Актов пока нет
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Создайте первый акт — отправьте позиции в ремонт
              </p>

              <Button render={undefined} size="sm" className="mt-4">
                <Link href="/transfers/new">
                  <Plus className="mr-1.5 size-4 inline" />
                  Создать акт
                </Link>
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Таблица для desktop */}
          <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-muted-foreground dark:bg-zinc-950/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Дата</th>
                    <th className="px-4 py-3 font-medium">Тип</th>
                    <th className="px-4 py-3 font-medium">№ документа</th>
                    <th className="px-4 py-3 font-medium">Водитель</th>
                    <th className="px-4 py-3 font-medium">Контрагент</th>
                    <th className="px-4 py-3 text-center font-medium">
                      Позиций
                    </th>
                    <th className="px-4 py-3 font-medium">Автор</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {transfers.map((transfer) => (
                    <tr
                      key={transfer.id}
                      role="link"
                      tabIndex={0}
                      onClick={() =>
                        router.push(`/transfers/${transfer.id}`)
                      }
                      onKeyDown={(event) => {
                        if (
                          event.key === 'Enter' ||
                          event.key === ' '
                        ) {
                          event.preventDefault();
                          router.push(`/transfers/${transfer.id}`);
                        }
                      }}
                      className="cursor-pointer transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 dark:hover:bg-zinc-800/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        {formatDate(transfer.occurredAt)}
                      </td>

                      <td className="px-4 py-3">
                        <TransferTypeBadge type={transfer.type} />
                      </td>

                      <td className="px-4 py-3">
                        {transfer.documentNumber ? (
                          <span className="font-mono text-xs">
                            {transfer.documentNumber}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {transfer.driverName ?? (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td
                        className="max-w-[200px] truncate px-4 py-3"
                        title={transfer.contractor ?? undefined}
                      >
                        {transfer.contractor ?? (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-center tabular-nums">
                        {transfer.linesCount}
                      </td>

                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {transfer.createdBy ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Мобильные карточки */}
          <div className="space-y-3 md:hidden">
            {transfers.map((transfer) => (
              <Link
                key={transfer.id}
                href={`/transfers/${transfer.id}`}
                className="block rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
              >
                <div className="flex items-center justify-between gap-2">
                  <TransferTypeBadge type={transfer.type} />

                  <span className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDate(transfer.occurredAt)}
                  </span>
                </div>

                <p className="mt-3 font-medium">
                  № {transfer.documentNumber ?? '—'}
                </p>

                {(transfer.driverName || transfer.contractor) && (
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {[transfer.driverName, transfer.contractor]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Позиций: {transfer.linesCount}</span>
                  <span>{formatDate(transfer.occurredAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
