import { PartStatus } from "@/app/generated/prisma/enums";
import type { Prisma } from "@/app/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";

import type {
  Paginated,
  PartModelSummary,
  PartItemListItem,
  StatusCounts,
} from "@/lib/queries/types";

import type { PartItemFilterInput } from "@/lib/validators/filters";

type PartItemWithModel = Prisma.PartItemGetPayload<{
  include: {
    model: {
      select: {
        id: true;
        name: true;
        category: true;
        vendor: true;
      };
    };
  };
}>;

/**
 * Преобразует комплектующее Prisma в тип для UI.
 */
function mapPartItem(item: PartItemWithModel): PartItemListItem {
  const model: PartModelSummary = {
    id: item.model.id,
    name: item.model.name,
    category: item.model.category,
    vendor: item.model.vendor,
  };

  return {
    id: item.id,
    modelId: item.modelId,
    condition: item.condition,
    status: item.status,
    serialNumber: item.serialNumber,
    location: item.location,
    notes: item.notes,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    model,
  };
}

/**
 * Создаёт счётчики всех статусов с нулевыми значениями.
 */
function createEmptyStatusCounts(): StatusCounts {
  return {
    ON_SHELF: 0,
    IN_REPAIR_BOX: 0,
    IN_REPAIR: 0,
    WRITTEN_OFF: 0,
  };
}

/**
 * Преобразует результат группировки Prisma в StatusCounts.
 */
function mapStatusGroups(
  groups: Array<{
    status: PartStatus;
    _count: {
      _all: number;
    };
  }>,
): StatusCounts {
  const counts = createEmptyStatusCounts();

  for (const group of groups) {
    counts[group.status] = group._count._all;
  }

  return counts;
}

/**
 * Возвращает страницу комплектующих с фильтрами и курсорной пагинацией.
 * Сортировка стабильная: сначала дата создания, затем идентификатор.
 */
export async function listPartItems(
  input: PartItemFilterInput,
): Promise<Paginated<PartItemListItem>> {
  await requireUser();

  const where: Prisma.PartItemWhereInput = {};

  if (input.status) {
    where.status = input.status;
  }

  if (input.modelId) {
    where.modelId = input.modelId;
  }

  if (input.category) {
    where.model = {
      category: input.category,
    };
  }

  if (input.condition) {
    where.condition = input.condition;
  }

  const search = input.search?.trim();

  if (search) {
    where.OR = [
      {
        serialNumber: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        notes: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        location: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        model: {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
      },
    ];
  }

  const rawItems = await prisma.partItem.findMany({
    where,

    take: input.limit + 1,

    ...(input.cursor
      ? {
        cursor: {
          id: input.cursor,
        },
        skip: 1,
      }
      : {}),

    orderBy: [
      {
        createdAt: "desc",
      },
      {
        id: "desc",
      },
    ],

    include: {
      model: {
        select: {
          id: true,
          name: true,
          category: true,
          vendor: true,
        },
      },
    },
  });

  // Дополнительная запись нужна только для определения наличия следующей страницы.
  const hasMore = rawItems.length > input.limit;

  const pageItems = hasMore
    ? rawItems.slice(0, input.limit)
    : rawItems;

  const items = pageItems.map(mapPartItem);

  const lastItem = pageItems[pageItems.length - 1];

  return {
    items,
    nextCursor: hasMore && lastItem ? lastItem.id : null,
  };
}

/**
 * Возвращает комплектующее по ID вместе с информацией о модели.
 * Если комплектующее не найдено, возвращает null.
 */
export async function getPartItemById(
  id: string,
): Promise<PartItemListItem | null> {
  await requireUser();

  const item = await prisma.partItem.findUnique({
    where: {
      id,
    },
    include: {
      model: {
        select: {
          id: true,
          name: true,
          category: true,
          vendor: true,
        },
      },
    },
  });

  if (!item) {
    return null;
  }

  return mapPartItem(item);
}

/**
 * Загружает несколько комплектующих по идентификаторам.
 * Сохраняет порядок переданных IDs. Максимум — 200 единиц за запрос.
 */
export async function getPartItemsByIds(
  ids: string[],
): Promise<PartItemListItem[]> {
  await requireUser();

  if (ids.length === 0) {
    return [];
  }

  if (ids.length > 200) {
    throw new Error("Слишком много позиций за один запрос");
  }

  const items = await prisma.partItem.findMany({
    where: {
      id: {
        in: ids,
      },
    },
    include: {
      model: {
        select: {
          id: true,
          name: true,
          category: true,
          vendor: true,
        },
      },
    },
  });

  // Prisma не гарантирует порядок записей для условия id IN (...).
  // Восстанавливаем порядок, в котором идентификаторы пришли от UI.
  const itemsById = new Map(
    items.map((item) => [item.id, item] as const),
  );

  return ids.flatMap((id) => {
    const item = itemsById.get(id);

    return item ? [mapPartItem(item)] : [];
  });
}

/**
 * Возвращает количество комплектующих по каждому статусу.
 * Отсутствующие статусы всегда имеют значение 0.
 */
export async function countPartItemsByStatus(): Promise<StatusCounts> {
  await requireUser();

  const groups = await prisma.partItem.groupBy({
    by: ["status"],
    _count: {
      _all: true,
    },
  });

  return mapStatusGroups(groups);
}