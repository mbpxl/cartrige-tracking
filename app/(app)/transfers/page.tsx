
import type { Metadata } from 'next';

import { TransfersClient } from '@/components/transfers/transfers-client';
import { listTransfers } from '@/lib/queries/transfers';
import type { TransferType } from '@/app/generated/prisma/enums';
import type { TransferFilterInput } from '@/lib/validators/filters';

export const metadata: Metadata = {
  title: 'Акты',
};

interface TransfersPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const TRANSFER_TYPES: readonly TransferType[] = [
  'TO_REPAIR',
  'FROM_REPAIR',
  'WRITE_OFF',
  'ADJUST',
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
 * Страница списка актов.
 *
 * Получает параметры фильтрации из URL, загружает акты
 * и передаёт данные клиентскому компоненту.
 */
export default async function TransfersPage({
  searchParams,
}: TransfersPageProps) {
  const sp = await searchParams;

  const typeRaw = getFirstParam(sp.type);
  const fromRaw = getFirstParam(sp.from);
  const toRaw = getFirstParam(sp.to);
  const contractorRaw = getFirstParam(sp.contractor)?.trim();
  const searchRaw = getFirstParam(sp.search)?.trim();
  const cursorRaw = getFirstParam(sp.cursor)?.trim();

  const type =
    typeRaw && TRANSFER_TYPES.some((item) => item === typeRaw)
      ? (typeRaw as TransferType)
      : undefined;

  const from = parseDate(fromRaw);
  const to = parseDate(toRaw);

  const contractor = contractorRaw || undefined;
  const search = searchRaw || undefined;
  const cursor = cursorRaw || undefined;

  const filter: TransferFilterInput = {
    type,
    from,
    to,
    contractor,
    search,
    cursor,
    limit: 50,
  };

  const page = await listTransfers(filter);

  return (
    <TransfersClient
      transfers={page.items}
      nextCursor={page.nextCursor}
      filters={{
        type,
        from: fromRaw,
        to: toRaw,
        contractor,
        search,
        cursor,
      }}
    />
  );
}
