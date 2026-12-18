// lib/queries/movements.ts

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";

import type { Prisma } from "@/app/generated/prisma/client";

import type {
  Paginated,
  MovementListItem,
} from "@/lib/queries/types";

import type { MovementFilterInput } from "@/lib/validators/filters";

// Выбираем данные комплектующего и его модели.
// В исходной схеме Movement.transferId является скалярным полем,
// без Prisma-связи с Transfer.
const movementInclude = {
  item: {
    select: {
      id: true,
      modelId: true,
      condition: true,
      model: {
        select: {
          id: true,
          name: true,
          category: true,
          vendor: true,
        },
      },
    },
  },
} satisfies Prisma.MovementInclude;

type MovementRecord = Prisma.MovementGetPayload<{
  include: typeof movementInclude;
}>;

// Данные акта, необходимые для отображения истории перемещений.
const movementTransferSelect = {
  id: true,
  type: true,
  occurredAt: true,
  documentNumber: true,
} satisfies Prisma.TransferSelect;

type MovementTransferRecord = Prisma.TransferGetPayload<{
  select: typeof movementTransferSelect;
}>;

/**
 * Преобразует движение Prisma и связанный акт в тип для UI.
 */
function mapMovement(
  movement: MovementRecord,
  transfer: MovementTransferRecord | null,
): MovementListItem {
  return {
    id: movement.id,
    createdAt: movement.createdAt,
    fromStatus: movement.fromStatus,
    toStatus: movement.toStatus,
    reason: movement.reason,
    itemId: movement.itemId,

    item: {
      id: movement.item.id,
      modelId: movement.item.modelId,
      condition: movement.item.condition,

      model: {
        id: movement.item.model.id,
        name: movement.item.model.name,
        category: movement.item.model.category,
        vendor: movement.item.model.vendor,
      },
    },

    transfer: transfer
      ? {
        id: transfer.id,
        type: transfer.type,
        occurredAt: transfer.occurredAt,
        documentNumber: transfer.documentNumber,
      }
      : null,
  };
}

/**
 * Загружает связанные акты одним дополнительным запросом
 * и восстанавливает соответствие между движениями и актами.
 *
 * Это необходимо, поскольку в текущей Prisma-схеме Movement.transferId
 * не оформлен как relation с моделью Transfer.
 */
async function mapMovements(
  movements: MovementRecord[],
): Promise<MovementListItem[]> {
  if (movements.length === 0) {
    return [];
  }

  const transferIds = [
    ...new Set(
      movements
        .map((movement) => movement.transferId)
        .filter((id): id is string => id !== null),
    ),
  ];

  const transfers =
    transferIds.length > 0
      ? await prisma.transfer.findMany({
        where: {
          id: {
            in: transferIds,
          },
        },
        select: movementTransferSelect,
      })
      : [];

  const transfersById = new Map(
    transfers.map((transfer) => [transfer.id, transfer] as const),
  );

  return movements.map((movement) => {
    const transfer = movement.transferId
      ? transfersById.get(movement.transferId) ?? null
      : null;

    return mapMovement(movement, transfer);
  });
}

/**
 * Возвращает журнал движений с фильтрами и курсорной пагинацией.
 * Фильтр статуса применяется к конечному статусу toStatus.
 */
export async function listMovements(
  input: MovementFilterInput,
): Promise<Paginated<MovementListItem>> {
  await requireUser();

  const where: Prisma.MovementWhereInput = {};

  if (input.from || input.to) {
    where.createdAt = {
      ...(input.from ? { gte: input.from } : {}),
      ...(input.to ? { lte: input.to } : {}),
    };
  }

  if (input.status) {
    where.toStatus = input.status;
  }

  if (input.modelId) {
    where.item = {
      modelId: input.modelId,
    };
  }

  const rawMovements = await prisma.movement.findMany({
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

    include: movementInclude,
  });

  const hasMore = rawMovements.length > input.limit;

  const pageMovements = hasMore
    ? rawMovements.slice(0, input.limit)
    : rawMovements;

  const items = await mapMovements(pageMovements);

  const lastItem = pageMovements[pageMovements.length - 1];

  return {
    items,
    nextCursor: hasMore && lastItem ? lastItem.id : null,
  };
}

/**
 * Возвращает историю перемещений конкретного комплектующего.
 * Движения расположены хронологически, от первого к последнему.
 * Максимальное количество записей — 500.
 */
export async function getItemMovements(
  itemId: string,
): Promise<MovementListItem[]> {
  await requireUser();

  const movements = await prisma.movement.findMany({
    where: {
      itemId,
    },
    orderBy: {
      createdAt: "asc",
    },
    take: 500,
    include: movementInclude,
  });

  return mapMovements(movements);
}

/**
 * Возвращает все движения, связанные с конкретным складским актом.
 * Движения расположены хронологически.
 */
export async function getMovementsByTransfer(
  transferId: string,
): Promise<MovementListItem[]> {
  await requireUser();

  const movements = await prisma.movement.findMany({
    where: {
      transferId,
    },
    orderBy: {
      createdAt: "asc",
    },
    include: movementInclude,
  });

  return mapMovements(movements);
}