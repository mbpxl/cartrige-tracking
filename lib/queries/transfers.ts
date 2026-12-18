// lib/queries/transfers.ts

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";

import type { Prisma } from "@/app/generated/prisma/client";

import type {
  Paginated,
  PartItemListItem,
  TransferSummary,
  TransferListItem,
  TransferDetail,
} from "@/lib/queries/types";

import type { TransferFilterInput } from "@/lib/validators/filters";

// Общая выборка для краткого представления акта.
const transferSummarySelect = {
  id: true,
  type: true,
  occurredAt: true,
  driverName: true,
  contractor: true,
  documentNumber: true,
  createdBy: true,
  _count: {
    select: {
      lines: true,
    },
  },
} satisfies Prisma.TransferSelect;

type TransferRecord = Prisma.TransferGetPayload<{
  select: typeof transferSummarySelect;
}>;

// Полная выборка акта с позициями и связанными моделями.
const transferDetailInclude = {
  lines: {
    include: {
      item: {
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
      },
    },
  },
} satisfies Prisma.TransferInclude;

type TransferDetailRecord = Prisma.TransferGetPayload<{
  include: typeof transferDetailInclude;
}>;

/**
 * Преобразует результат Prisma в краткое представление акта.
 */
function mapTransferSummary(
  transfer: TransferRecord,
): TransferSummary {
  return {
    id: transfer.id,
    type: transfer.type,
    occurredAt: transfer.occurredAt,
    driverName: transfer.driverName,
    contractor: transfer.contractor,
    documentNumber: transfer.documentNumber,
    linesCount: transfer._count.lines,
  };
}

/**
 * Преобразует результат Prisma в элемент списка актов.
 */
function mapTransferListItem(
  transfer: TransferRecord,
): TransferListItem {
  return {
    ...mapTransferSummary(transfer),
    createdBy: transfer.createdBy,
  };
}

/**
 * Преобразует комплектующее из акта в нейтральный тип для UI.
 */
function mapPartItem(
  item: TransferDetailRecord["lines"][number]["item"],
): PartItemListItem {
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
    model: {
      id: item.model.id,
      name: item.model.name,
      category: item.model.category,
      vendor: item.model.vendor,
    },
  };
}

/**
 * Возвращает список складских актов с фильтрами и курсорной пагинацией.
 * Сортировка стабильная: по дате операции и идентификатору.
 */
export async function listTransfers(
  input: TransferFilterInput,
): Promise<Paginated<TransferListItem>> {
  await requireUser();

  const where: Prisma.TransferWhereInput = {};

  if (input.type) {
    where.type = input.type;
  }

  if (input.from || input.to) {
    where.occurredAt = {
      ...(input.from ? { gte: input.from } : {}),
      ...(input.to ? { lte: input.to } : {}),
    };
  }

  const contractor = input.contractor?.trim();

  if (contractor) {
    where.contractor = {
      contains: contractor,
      mode: "insensitive",
    };
  }

  const search = input.search?.trim();

  if (search) {
    where.OR = [
      {
        documentNumber: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        driverName: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        contractor: {
          contains: search,
          mode: "insensitive",
        },
      },
    ];
  }

  const rawTransfers = await prisma.transfer.findMany({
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
        occurredAt: "desc",
      },
      {
        id: "desc",
      },
    ],

    select: transferSummarySelect,
  });

  const hasMore = rawTransfers.length > input.limit;

  const pageTransfers = hasMore
    ? rawTransfers.slice(0, input.limit)
    : rawTransfers;

  const items = pageTransfers.map(mapTransferListItem);

  const lastItem = pageTransfers[pageTransfers.length - 1];

  return {
    items,
    nextCursor: hasMore && lastItem ? lastItem.id : null,
  };
}

/**
 * Возвращает полный акт по ID вместе со всеми позициями.
 * Исторические snapshot-поля сохраняются независимо от текущей модели.
 */
export async function getTransferById(
  id: string,
): Promise<TransferDetail | null> {
  await requireUser();

  const transfer = await prisma.transfer.findUnique({
    where: {
      id,
    },
    include: transferDetailInclude,
  });

  if (!transfer) {
    return null;
  }

  return {
    id: transfer.id,
    type: transfer.type,
    occurredAt: transfer.occurredAt,
    driverName: transfer.driverName,
    contractor: transfer.contractor,
    documentNumber: transfer.documentNumber,
    notes: transfer.notes,
    createdBy: transfer.createdBy,
    //@ts-ignore
    createdAt: transfer.createdAt,

    // В существующем types.ts TransferDetail расширяет TransferListItem,
    // поэтому сохраняем также количество строк акта.
    linesCount: transfer.lines.length,

    lines: transfer.lines.map((line) => ({
      id: line.id,
      itemId: line.itemId,

      // Используем снимки на момент операции, а не текущие данные модели.
      snapshotModelName: line.snapshotModelName,
      snapshotCategory: line.snapshotCategory,
      snapshotCondition: line.snapshotCondition,

      item: mapPartItem(line.item),
    })),
  };
}

/**
 * Возвращает последние складские акты.
 * По умолчанию — 5 записей, максимально — 50.
 */
export async function getRecentTransfers(
  limit = 5,
): Promise<TransferSummary[]> {
  await requireUser();

  const safeLimit = Number.isFinite(limit)
    ? Math.min(Math.max(Math.trunc(limit), 1), 50)
    : 5;

  const transfers = await prisma.transfer.findMany({
    orderBy: {
      occurredAt: "desc",
    },
    take: safeLimit,
    select: transferSummarySelect,
  });

  return transfers.map(mapTransferSummary);
}

/**
 * Возвращает все акты, в которых участвовало указанное комплектующее.
 * Результат отсортирован от последних операций к первым.
 */
export async function getTransfersForItem(
  itemId: string,
): Promise<TransferSummary[]> {
  await requireUser();

  const transfers = await prisma.transfer.findMany({
    where: {
      lines: {
        some: {
          itemId,
        },
      },
    },
    orderBy: {
      occurredAt: "desc",
    },
    select: transferSummarySelect,
  });

  return transfers.map(mapTransferSummary);
}