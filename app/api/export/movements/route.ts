// app/api/export/movements/route.ts

import { format, isValid, parseISO } from "date-fns";

import type { Prisma } from "@/app/generated/prisma/client";
import {
  PartStatus,
} from "@/app/generated/prisma/enums";

import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth-guards";
import { formatDateTime } from "@/lib/utils";

import { csvResponse } from "@/lib/csv";

import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  TRANSFER_TYPE_LABELS,
} from "@/lib/enum-labels";

type ParsedDate =
  | { valid: true; date?: Date }
  | { valid: false };

/**
 * Безопасно разбирает ISO-дату из query-параметра.
 */
function parseDateParameter(
  value: string | null,
): ParsedDate {
  const normalized = value?.trim();

  if (!normalized) {
    return {
      valid: true,
    };
  }

  const date = parseISO(normalized);

  if (!isValid(date)) {
    return {
      valid: false,
    };
  }

  return {
    valid: true,
    date,
  };
}

/**
 * Проверяет, что строка соответствует существующему статусу комплектующего.
 */
function isPartStatus(value: string): value is PartStatus {
  return Object.values(PartStatus).some(
    (status) => status === value,
  );
}

/**
 * Экспортирует журнал движений комплектующих в CSV.
 *
 * Поддерживает фильтры from, to, modelId и status.
 * Доступен всем авторизованным пользователям.
 */

export async function GET(request: Request): Promise<Response> {
  try {
    await requireUser();

    const searchParams = new URL(request.url).searchParams;

    const modelId = searchParams.get("modelId")?.trim() || null;
    const statusParam = searchParams.get("status")?.trim() || null;

    const fromResult = parseDateParameter(
      searchParams.get("from"),
    );

    const toResult = parseDateParameter(
      searchParams.get("to"),
    );

    if (!fromResult.valid || !toResult.valid) {
      return new Response("Invalid query", {
        status: 400,
      });
    }

    if (statusParam && !isPartStatus(statusParam)) {
      return new Response("Invalid query", {
        status: 400,
      });
    }

    const from = fromResult.date;
    const to = toResult.date;

    if (from && to && from > to) {
      return new Response("Invalid query", {
        status: 400,
      });
    }

    const where: Prisma.MovementWhereInput = {};

    if (from || to) {
      where.createdAt = {
        ...(from ? { gte: from } : {}),
        ...(to ? { lte: to } : {}),
      };
    }

    if (modelId) {
      where.item = {
        modelId,
      };
    }

    if (statusParam) {
      //@ts-ignore
      where.toStatus = statusParam;
    }

    // В текущей схеме Movement.transferId является скалярным полем,
    // а Prisma relation с Transfer отсутствует.
    // Поэтому акт загружается отдельным пакетным запросом ниже.
    const movements = await prisma.movement.findMany({
      where,
      orderBy: [
        {
          createdAt: "desc",
        },
        {
          id: "desc",
        },
      ],
      include: {
        item: {
          include: {
            model: {
              select: {
                name: true,
                category: true,
                vendor: true,
              },
            },
          },
        },
      },
    });

    // Собираем уникальные ID актов, связанных с движениями.
    const transferIds = [
      ...new Set(
        movements
          .map((movement) => movement.transferId)
          .filter((id): id is string => id !== null),
      ),
    ];

    // Загружаем все связанные акты одним запросом вместо N+1.
    const transfers =
      transferIds.length > 0
        ? await prisma.transfer.findMany({
          where: {
            id: {
              in: transferIds,
            },
          },
          select: {
            id: true,
            type: true,
            occurredAt: true,
            documentNumber: true,
          },
        })
        : [];

    const transfersById = new Map(
      transfers.map((transfer) => [
        transfer.id,
        transfer,
      ] as const),
    );

    const rows: unknown[][] = [
      [
        "Дата",
        "Модель",
        "Категория",
        "Из статуса",
        "В статус",
        "Причина",
        "ID акта (номер)",
        "Тип акта",
      ],
    ];

    for (const movement of movements) {
      const transfer = movement.transferId
        ? transfersById.get(movement.transferId)
        : undefined;

      rows.push([
        formatDateTime(movement.createdAt),
        movement.item.model.name,
        CATEGORY_LABELS[movement.item.model.category],

        movement.fromStatus
          ? STATUS_LABELS[movement.fromStatus]
          : "—",

        STATUS_LABELS[movement.toStatus],
        movement.reason ?? "",
        transfer?.documentNumber ?? "",
        transfer
          ? TRANSFER_TYPE_LABELS[transfer.type]
          : "",
      ]);
    }

    const filename = `movements-${format(
      new Date(),
      "yyyy-MM-dd",
    )}.csv`;

    return csvResponse(filename, rows);
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return new Response("Unauthorized", {
        status: 401,
      });
    }

    console.error("[export:movements]", error);

    return new Response("Internal Server Error", {
      status: 500,
    });
  }
}