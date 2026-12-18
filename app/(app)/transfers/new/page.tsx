import type { Metadata } from 'next';
import { PartStatus, TransferType } from '@/app/generated/prisma/enums';
import { getPartItemsByIds } from '@/lib/queries/items';
import { TransferWizard } from '@/components/transfers/transfer-wizard';

export const metadata: Metadata = {
  title: 'Новый акт',
};

type NewTransferPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Возвращает первое строковое значение query-параметра.
 */
function getFirstString(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === 'string') {
    return value;
  }

  return value?.[0];
}

/**
 * Проверяет, что строка соответствует поддерживаемому типу акта.
 */
function parseTransferType(value: string | undefined): TransferType | undefined {
  const supportedTypes: TransferType[] = [
    TransferType.TO_REPAIR,
    TransferType.FROM_REPAIR,
    TransferType.WRITE_OFF,
  ];

  return supportedTypes.find((type) => type === value);
}

/**
 * Определяет тип акта по статусам переданных позиций.
 *
 * Смешанный набор статусов, содержащий списанные позиции,
 * не позволяет автоматически определить тип.
 */
async function detectTransferType(
  itemIds: string[]
): Promise<TransferType | undefined> {
  const items = await getPartItemsByIds(itemIds);

  if (items.length === 0) {
    return undefined;
  }

  const statuses = items.map((item) => item.status);

  if (statuses.every((status) => status === PartStatus.IN_REPAIR_BOX)) {
    return TransferType.TO_REPAIR;
  }

  if (statuses.every((status) => status === PartStatus.IN_REPAIR)) {
    return TransferType.FROM_REPAIR;
  }

  if (statuses.every((status) => status !== PartStatus.WRITTEN_OFF)) {
    return TransferType.WRITE_OFF;
  }

  return undefined;
}

/**
 * Страница создания акта с предварительным выбором типа и позиций
 * через query-параметры.
 */
export default async function NewTransferPage({
  searchParams,
}: NewTransferPageProps) {
  const sp = await searchParams;

  const typeRaw = getFirstString(sp.type);
  const itemIdsRaw = getFirstString(sp.itemIds);

  const itemIds = itemIdsRaw
    ? Array.from(
      new Set(
        itemIdsRaw
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean)
      )
    )
    : undefined;

  let initialType = parseTransferType(typeRaw);

  if (!initialType && itemIds && itemIds.length > 0) {
    initialType = await detectTransferType(itemIds);
  }

  return (
    <div className="max-w-3xl">
      <TransferWizard
        initialType={initialType}
        initialItemIds={itemIds}
      />
    </div>
  );
}