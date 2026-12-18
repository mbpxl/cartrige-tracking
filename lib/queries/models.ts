import { PartStatus } from "@/app/generated/prisma/enums";
import type { Prisma } from "@/app/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";

import type {
  PartModelSummary,
  PartModelListItem,
} from "@/lib/queries/types";

type ModelCounts = PartModelListItem["counts"];

type PartModelWithCount = Prisma.PartModelGetPayload<{
  include: {
    _count: {
      select: {
        items: true;
      };
    };
  };
}>;

/**
 * Создаёт счётчики комплектующих модели с нулевыми значениями.
 */
function createEmptyModelCounts(): ModelCounts {
  return {
    onShelf: 0,
    inBox: 0,
    inRepair: 0,
    writtenOff: 0,
  };
}

/**
 * Преобразует результат группировки Prisma в счётчики модели.
 */
function incrementModelCount(
  counts: ModelCounts,
  status: PartStatus,
  amount: number,
): void {
  switch (status) {
    case PartStatus.ON_SHELF:
      counts.onShelf += amount;
      break;

    case PartStatus.IN_REPAIR_BOX:
      counts.inBox += amount;
      break;

    case PartStatus.IN_REPAIR:
      counts.inRepair += amount;
      break;

    case PartStatus.WRITTEN_OFF:
      counts.writtenOff += amount;
      break;
  }
}

/**
 * Преобразует модель Prisma в нейтральный тип для UI.
 */
function mapPartModel(
  model: PartModelWithCount,
  counts: ModelCounts,
): PartModelListItem {
  return {
    id: model.id,
    name: model.name,
    category: model.category,
    vendor: model.vendor,
    compatibleWith: model.compatibleWith,
    notes: model.notes,
    createdAt: model.createdAt,
    updatedAt: model.updatedAt,
    counts,
  };
}

/**
 * Возвращает все модели комплектующих с количеством единиц
 * в каждом статусе. Сортировка выполняется по названию и производителю.
 */
export async function listPartModels(): Promise<PartModelListItem[]> {
  await requireUser();

  const [models, statusGroups] = await Promise.all([
    prisma.partModel.findMany({
      orderBy: [
        { name: "asc" },
        { vendor: "asc" },
      ],
      include: {
        _count: {
          select: {
            items: true,
          },
        },
      },
    }),

    prisma.partItem.groupBy({
      by: ["modelId", "status"],
      _count: {
        _all: true,
      },
    }),
  ]);

  // Инициализируем счётчики для всех моделей, включая модели без единиц.
  const countsByModel = new Map<string, ModelCounts>();

  for (const model of models) {
    countsByModel.set(model.id, createEmptyModelCounts());
  }

  for (const group of statusGroups) {
    const counts = countsByModel.get(group.modelId);

    if (!counts) {
      continue;
    }

    incrementModelCount(
      counts,
      group.status,
      group._count._all,
    );
  }

  return models.map((model) =>
    mapPartModel(
      model,
      countsByModel.get(model.id) ?? createEmptyModelCounts(),
    ),
  );
}

/**
 * Возвращает модель по ID вместе с количеством комплектующих
 * в каждом статусе. Если модель не найдена, возвращает null.
 */
export async function getPartModelById(
  id: string,
): Promise<PartModelListItem | null> {
  await requireUser();

  const [model, statusGroups] = await Promise.all([
    prisma.partModel.findUnique({
      where: {
        id,
      },
      include: {
        _count: {
          select: {
            items: true,
          },
        },
      },
    }),

    prisma.partItem.groupBy({
      by: ["status"],
      where: {
        modelId: id,
      },
      _count: {
        _all: true,
      },
    }),
  ]);

  if (!model) {
    return null;
  }

  const counts = createEmptyModelCounts();

  for (const group of statusGroups) {
    incrementModelCount(
      counts,
      group.status,
      group._count._all,
    );
  }

  return mapPartModel(model, counts);
}

/**
 * Выполняет быстрый поиск моделей по названию или производителю.
 * Возвращает сокращённую информацию для селектов и поиска.
 */
export async function searchPartModels(
  query: string,
  limit = 20,
): Promise<PartModelSummary[]> {
  await requireUser();

  const normalizedQuery = query.trim();

  if (!normalizedQuery) {
    return [];
  }

  const safeLimit = Number.isFinite(limit)
    ? Math.min(Math.max(Math.trunc(limit), 1), 100)
    : 20;

  const models = await prisma.partModel.findMany({
    where: {
      OR: [
        {
          name: {
            contains: normalizedQuery,
            mode: "insensitive",
          },
        },
        {
          vendor: {
            contains: normalizedQuery,
            mode: "insensitive",
          },
        },
      ],
    },
    orderBy: {
      name: "asc",
    },
    take: safeLimit,
    select: {
      id: true,
      name: true,
      category: true,
      vendor: true,
    },
  });

  return models.map((model): PartModelSummary => ({
    id: model.id,
    name: model.name,
    category: model.category,
    vendor: model.vendor,
  }));
}