// app/(app)/inventory/page.tsx

import type { Metadata } from "next";

import type {
  PartCategory,
  PartCondition,
  PartStatus,
} from "@/app/generated/prisma/enums";

import type { PartItemFilterInput } from "@/lib/validators/filters";
import type { PartModelSummary } from "@/lib/queries/types";

import { listPartItems, countPartItemsByStatus } from "@/lib/queries/items";
import { listPartModels } from "@/lib/queries/models";

import { InventoryClient } from "@/components/inventory/inventory-client";

export const metadata: Metadata = {
  title: "Инвентарь",
};

type InventoryPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

const STATUS_VALUES = [
  "ON_SHELF",
  "IN_REPAIR_BOX",
  "IN_REPAIR",
  "WRITTEN_OFF",
] as const satisfies readonly PartStatus[];

const CATEGORY_VALUES = [
  "CARTRIDGE",
  "DRUM",
  "FUSER",
  "DEVELOPER",
  "OTHER",
] as const satisfies readonly PartCategory[];

const CONDITION_VALUES = [
  "NEW",
  "REFILLED",
  "USED",
] as const satisfies readonly PartCondition[];

function getFirstValue(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isPartStatus(
  value: string | undefined,
): value is PartStatus {
  return value !== undefined &&
    STATUS_VALUES.some((status) => status === value);
}

function isPartCategory(
  value: string | undefined,
): value is PartCategory {
  return value !== undefined &&
    CATEGORY_VALUES.some((category) => category === value);
}

function isPartCondition(
  value: string | undefined,
): value is PartCondition {
  return value !== undefined &&
    CONDITION_VALUES.some((condition) => condition === value);
}

/**
 * Страница инвентаря.
 * Читает фильтры из URL, загружает позиции, счётчики и справочник моделей.
 */
export default async function InventoryPage({
  searchParams,
}: InventoryPageProps) {
  // В Next.js 16 searchParams является Promise.
  const sp = await searchParams;

  const statusRaw = getFirstValue(sp.status);
  const categoryRaw = getFirstValue(sp.category);
  const conditionRaw = getFirstValue(sp.condition);
  const modelIdRaw = getFirstValue(sp.modelId);
  const searchRaw = getFirstValue(sp.search);
  const cursorRaw = getFirstValue(sp.cursor);

  // Проверяем enum-значения до передачи в Prisma.
  const status = isPartStatus(statusRaw) ? statusRaw : undefined;
  const category = isPartCategory(categoryRaw) ? categoryRaw : undefined;
  const condition = isPartCondition(conditionRaw)
    ? conditionRaw
    : undefined;

  const modelId = modelIdRaw?.trim() || undefined;
  const search = searchRaw?.trim() || undefined;
  const cursor = cursorRaw?.trim() || undefined;

  const filter: PartItemFilterInput = {
    limit: 50,
    ...(status ? { status } : {}),
    ...(category ? { category } : {}),
    ...(condition ? { condition } : {}),
    ...(modelId ? { modelId } : {}),
    ...(search ? { search } : {}),
    ...(cursor ? { cursor } : {}),
  };

  // Все необходимые данные загружаются параллельно.
  const [page, counts, allModels] = await Promise.all([
    listPartItems(filter),
    countPartItemsByStatus(),
    listPartModels(),
  ]);

  const modelSummaries: PartModelSummary[] = allModels.map(
    ({ id, name, category: modelCategory, vendor }) => ({
      id,
      name,
      category: modelCategory,
      vendor,
    }),
  );

  return (
    <InventoryClient
      items={page.items}
      nextCursor={page.nextCursor}
      counts={counts}
      models={modelSummaries}
      filters={{
        ...(status ? { status } : {}),
        ...(category ? { category } : {}),
        ...(condition ? { condition } : {}),
        ...(modelId ? { modelId } : {}),
        ...(search ? { search } : {}),
        ...(cursor ? { cursor } : {}),
      }}
    />
  );
}