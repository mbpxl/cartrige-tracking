'use client';

import { useMemo, useState } from 'react';
import {
  MapPin,
  PackageX,
  Search,
} from 'lucide-react';
import type { TransferType } from '@/app/generated/prisma/enums';
import type { PartItemListItem } from '@/lib/queries/types';
import { CategoryBadge } from '@/components/shared/category-badge';
import { ConditionBadge } from '@/components/shared/condition-badge';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

type StepItemsSelectionProps = {
  candidates: PartItemListItem[];
  loading: boolean;
  error: string | null;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onRetry: () => void;
  type: TransferType;
  initialItemIds?: string[];
};

/**
 * Возвращает пояснение о статусах, доступных для выбранного типа акта.
 */
function getStatusHint(type: TransferType): string {
  switch (type) {
    case 'TO_REPAIR':
      return 'Доступны позиции из коробки на ремонт.';
    case 'FROM_REPAIR':
      return 'Доступны позиции, находящиеся в ремонте.';
    case 'WRITE_OFF':
      return 'Доступны все позиции, кроме уже списанных.';
    default:
      return '';
  }
}

/**
 * Возвращает пояснение для пустого списка кандидатов.
 */
function getEmptyHint(type: TransferType): string {
  switch (type) {
    case 'TO_REPAIR':
      return 'Для отправки в ремонт нужны позиции со статусом «В коробке на ремонт».';
    case 'FROM_REPAIR':
      return 'Для поступления из ремонта нужны позиции со статусом «В ремонте».';
    case 'WRITE_OFF':
      return 'Нет позиций, которые можно списать. Списанные позиции выбрать нельзя.';
    default:
      return 'Для выбранного типа акта нет подходящих позиций.';
  }
}

/**
 * Второй шаг мастера: поиск и выбор позиций для акта.
 */
export function StepItemsSelection({
  candidates,
  loading,
  error,
  selectedIds,
  onToggle,
  onSelectAll,
  onClearAll,
  onRetry,
  type,
  initialItemIds,
}: StepItemsSelectionProps) {
  const [search, setSearch] = useState('');

  const filteredCandidates = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('ru');

    if (!normalizedSearch) {
      return candidates;
    }

    return candidates.filter((item) => {
      const searchableValues = [
        item.model.name,
        item.model.vendor,
        item.serialNumber,
        item.location,
      ];

      return searchableValues.some((value) =>
        value?.toLocaleLowerCase('ru').includes(normalizedSearch)
      );
    });
  }, [candidates, search]);

  const unavailableInitialCount = useMemo(() => {
    if (loading || error || !initialItemIds?.length) {
      return 0;
    }

    const candidateIds = new Set(candidates.map((item) => item.id));

    return initialItemIds.filter((id) => !candidateIds.has(id)).length;
  }, [candidates, error, initialItemIds, loading]);

  return (
    <section>
      <h2 className="mb-1 text-lg font-semibold">
        Шаг 2. Выберите позиции
      </h2>

      <p className="mb-4 text-sm text-muted-foreground">
        {getStatusHint(type)}
      </p>

      {unavailableInitialCount > 0 && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
        >
          Некоторые выбранные позиции ({unavailableInitialCount}) недоступны
          для этого типа акта и не будут включены.
        </div>
      )}

      <div className="relative mb-4">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />

        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Поиск по модели, серийнику, локации..."
          className="pl-9"
          aria-label="Поиск позиций"
        />
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-[76px] w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
        >
          <p>{error}</p>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="mt-3"
          >
            Повторить
          </Button>
        </div>
      ) : candidates.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-300 px-4 py-10 text-center dark:border-zinc-800">
          <PackageX className="mb-3 h-9 w-9 text-muted-foreground" />

          <p className="font-medium">Нет подходящих позиций</p>

          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {getEmptyHint(type)}
          </p>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onSelectAll}
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Выбрать все
              </button>

              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="text-muted-foreground hover:text-foreground hover:underline"
                >
                  Снять выбор
                </button>
              )}
            </div>

            <span className="text-muted-foreground">
              Выбрано: {selectedIds.size} из {candidates.length}
            </span>
          </div>

          {filteredCandidates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-muted-foreground dark:border-zinc-800">
              Ничего не найдено по запросу
            </div>
          ) : (
            <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
              {filteredCandidates.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 p-3 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/40"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => onToggle(item.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-zinc-300 accent-indigo-600"
                    aria-label={`Выбрать ${item.model.name}`}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {item.model.name}
                    </p>

                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <CategoryBadge category={item.model.category} />
                      <ConditionBadge condition={item.condition} />
                      <StatusBadge status={item.status} />
                    </div>

                    {(item.serialNumber || item.location) && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {item.serialNumber && (
                          <span className="font-mono">
                            № {item.serialNumber}
                          </span>
                        )}

                        {item.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            {item.location}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </label>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}