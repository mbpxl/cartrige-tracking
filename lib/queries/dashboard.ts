// lib/queries/dashboard.ts

import { format, subDays, startOfDay } from "date-fns";

import {
  PartCategory,
  PartStatus,
  TransferType,
} from "@/app/generated/prisma/enums";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-guards";

import type {
  DashboardStats,
  StatusCounts,
  CategoryStatusBreakdown,
  TransferSummary,
} from "@/lib/queries/types";

/**
 * Создаёт счётчики всех статусов, изначально равные нулю.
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
 * Создаёт матрицу всех категорий и статусов с нулевыми значениями.
 */
function createEmptyCategoryBreakdown(): CategoryStatusBreakdown {
  return {
    [PartCategory.CARTRIDGE]: createEmptyStatusCounts(),
    [PartCategory.DRUM]: createEmptyStatusCounts(),
    [PartCategory.FUSER]: createEmptyStatusCounts(),
    [PartCategory.DEVELOPER]: createEmptyStatusCounts(),
    [PartCategory.OTHER]: createEmptyStatusCounts(),
  };
}

/**
 * Возвращает общую статистику склада для дашборда.
 *
 * Все запросы выполняются параллельно. Доступ разрешён только
 * авторизованным пользователям.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  await requireUser();

  const now = new Date();

  const thirtyDaysAgo = new Date(
    now.getTime() - 30 * 24 * 60 * 60 * 1000,
  );

  const fourteenDaysAgo = new Date(
    now.getTime() - 14 * 24 * 60 * 60 * 1000,
  );

  const [
    statusGroups,
    itemsByCategory,
    sentLast30Days,
    itemsInBox,
    recentTransfersRaw,
    dailyTransfersRaw,
  ] = await Promise.all([
    // 1. Общее количество комплектующих по статусам.
    prisma.partItem.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),

    // 2. Комплектующие для построения матрицы «категория × статус».
    // TODO: При большом количестве записей заменить на агрегацию через SQL.
    prisma.partItem.findMany({
      select: {
        status: true,
        model: {
          select: {
            category: true,
          },
        },
      },
    }),

    // 3. Количество позиций, отправленных в ремонт за последние 30 дней.
    prisma.transferLine.count({
      where: {
        transfer: {
          type: TransferType.TO_REPAIR,
          occurredAt: {
            gte: thirtyDaysAgo,
          },
        },
      },
    }),

    // 4. Комплектующие, находящиеся в коробке.
    // Берём последнее движение именно в IN_REPAIR_BOX,
    // а не updatedAt самой единицы.
    prisma.partItem.findMany({
      where: {
        status: PartStatus.IN_REPAIR_BOX,
      },
      select: {
        id: true,
        movements: {
          where: {
            toStatus: PartStatus.IN_REPAIR_BOX,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            createdAt: true,
          },
        },
      },
    }),

    // 5. Последние пять складских актов.
    prisma.transfer.findMany({
      orderBy: {
        occurredAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        type: true,
        occurredAt: true,
        driverName: true,
        contractor: true,
        documentNumber: true,
        _count: {
          select: {
            lines: true,
          },
        },
      },
    }),

    // 6. Акты отправки в ремонт за последние 30 дней.
    // Количество строк каждого акта используется для дневной статистики.
    prisma.transfer.findMany({
      where: {
        type: TransferType.TO_REPAIR,
        occurredAt: {
          gte: thirtyDaysAgo,
        },
      },
      select: {
        occurredAt: true,
        _count: {
          select: {
            lines: true,
          },
        },
      },
    }),
  ]);

  // ---------------------------------------------------------
  // Общее количество по статусам.
  // ---------------------------------------------------------

  const counts = createEmptyStatusCounts();

  for (const group of statusGroups) {
    counts[group.status] = group._count._all;
  }

  // ---------------------------------------------------------
  // Матрица «категория × статус».
  // ---------------------------------------------------------

  const byCategory = createEmptyCategoryBreakdown();

  for (const item of itemsByCategory) {
    byCategory[item.model.category][item.status] += 1;
  }

  // ---------------------------------------------------------
  // Комплектующие, ожидающие отправки более 14 дней.
  // ---------------------------------------------------------

  const pendingInBoxOlderThan14Days = itemsInBox.filter((item) => {
    const lastBoxMovement = item.movements[0];

    return (
      lastBoxMovement !== undefined &&
      lastBoxMovement.createdAt < fourteenDaysAgo
    );
  }).length;

  // ---------------------------------------------------------
  // Последние складские акты.
  // ---------------------------------------------------------

  const recentTransfers: TransferSummary[] = recentTransfersRaw.map(
    (transfer) => ({
      id: transfer.id,
      type: transfer.type,
      occurredAt: transfer.occurredAt,
      driverName: transfer.driverName,
      contractor: transfer.contractor,
      documentNumber: transfer.documentNumber,
      linesCount: transfer._count.lines,
    }),
  );

  // ---------------------------------------------------------
  // Количество отправленных позиций по дням.
  // ---------------------------------------------------------

  const dailyCounts = new Map<string, number>();

  for (const transfer of dailyTransfersRaw) {
    const dateKey = format(transfer.occurredAt, "yyyy-MM-dd");

    const currentCount = dailyCounts.get(dateKey) ?? 0;

    dailyCounts.set(
      dateKey,
      currentCount + transfer._count.lines,
    );
  }

  // Формируем ровно 30 календарных дней, включая сегодняшний.
  // Используется локальная таймзона сервера.
  // TODO: Для единой статистики на серверах с разными таймзонами
  // следует перейти на явно заданную временную зону, например Europe/Moscow.
  const today = startOfDay(now);

  const firstDay = subDays(today, 29);

  const dailySent: DashboardStats["dailySent"] = Array.from(
    { length: 30 },
    (_, index) => {
      const currentDay = subDays(firstDay, -index);
      const dateKey = format(currentDay, "yyyy-MM-dd");

      return {
        date: dateKey,
        count: dailyCounts.get(dateKey) ?? 0,
      };
    },
  );

  return {
    counts,
    byCategory,
    sentLast30Days,
    pendingInBoxOlderThan14Days,
    recentTransfers,
    dailySent,
  };
}