
import type { Metadata } from 'next';

import { HistoryClient } from '@/components/history/history-client';

import { listMovements } from '@/lib/queries/movements';
import { listPartModels } from '@/lib/queries/models';

import type {
  MovementFilterInput,
} from '@/lib/validators/filters';

import type {
  PartStatus,
} from '@/app/generated/prisma/enums';

import type {
  PartModelSummary,
} from '@/lib/queries/types';

export const metadata: Metadata = {
  title: 'История',
};

interface HistoryPageProps {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}

const PART_STATUSES: readonly PartStatus[] = [
  'ON_SHELF',
  'IN_REPAIR_BOX',
  'IN_REPAIR',
  'WRITTEN_OFF',
];

/**
 * Возвращает первое значение параметра URL.
 */
function getFirstParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Преобразует строку в Date.
 * Возвращает undefined, если дата отсутствует или некорректна.
 */
function parseDate(value: string | undefined): Date | undefined {
  if (!value) return undefined;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Проверяет, соответствует ли строка одному из статусов позиции.
 */
function isPartStatus(
  value: string | undefined,
): value is PartStatus {
  return (
    value !== undefined &&
    PART_STATUSES.some((status) => status === value)
  );
}

/**
 * Страница истории движений.
 *
 * Получает фильтры из URL, загружает историю движений
 * и список моделей для фильтрации.
 */
export default async function HistoryPage({
  searchParams,
}: HistoryPageProps) {
  const sp = await searchParams;

  const fromRaw = getFirstParam(sp.from);
  const toRaw = getFirstParam(sp.to);
  const modelIdRaw = getFirstParam(sp.modelId)?.trim();
  const statusRaw = getFirstParam(sp.status);
  const cursorRaw = getFirstParam(sp.cursor)?.trim();

  const from = parseDate(fromRaw);
  const to = parseDate(toRaw);

  const modelId = modelIdRaw || undefined;
  const status = isPartStatus(statusRaw)
    ? statusRaw
    : undefined;
  const cursor = cursorRaw || undefined;

  const filter: MovementFilterInput = {
    from,
    to,
    modelId,
    status,
    limit: 50,
    cursor,
  };

  const [page, allModels] = await Promise.all([
    listMovements(filter),
    listPartModels(),
  ]);

  const models: PartModelSummary[] = allModels.map(
    ({ id, name, category, vendor }) => ({
      id,
      name,
      category,
      vendor,
    }),
  );

  return (
    <HistoryClient
      movements={page.items}
      nextCursor={page.nextCursor}
      models={models}
      filters={{
        from: fromRaw,
        to: toRaw,
        modelId,
        status,
        cursor,
      }}
    />
  );
}
