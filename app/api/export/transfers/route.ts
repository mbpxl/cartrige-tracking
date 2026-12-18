// app/api/export/transfers/route.ts

import { format, isValid, parseISO } from "date-fns";

import type { Prisma } from "@/app/generated/prisma/client";
import { TransferType } from "@/app/generated/prisma/enums";

import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth-guards";
import { formatDateTime } from "@/lib/utils";

import { csvResponse } from "@/lib/csv";

import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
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
 * Проверяет, что строка соответствует существующему типу акта.
 */
function isTransferType(value: string): value is TransferType {
  return Object.values(TransferType).some(
    (transferType) => transferType === value,
  );
}

/**
 * Экспортирует складские акты в CSV.
 * Каждая строка файла соответствует одной позиции конкретного акта.
 *
 * Поддерживает фильтры from, to и type.
 */

export async function GET(request: Request): Promise<Response> {
  try {
    await requireUser();

    const searchParams = new URL(request.url).searchParams;

    const typeParam = searchParams.get("type")?.trim() || null;

    const fromResult = parseDateParameter(
      searchParams.get("from"),
    );

    const toResult = parseDateParameter(
      searchParams.get("to"),
    );

    // Некорректные даты и типы не игнорируются, а приводят к HTTP 400.
    if (!fromResult.valid || !toResult.valid) {
      return new Response("Invalid query", {
        status: 400,
      });
    }

    if (typeParam && !isTransferType(typeParam)) {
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

    const where: Prisma.TransferWhereInput = {};

    if (typeParam) {
      //@ts-ignore
      where.type = typeParam;
    }

    if (from || to) {
      where.occurredAt = {
        ...(from ? { gte: from } : {}),
        ...(to ? { lte: to } : {}),
      };
    }

    const transfers = await prisma.transfer.findMany({
      where,
      orderBy: [
        {
          occurredAt: "desc",
        },
        {
          id: "desc",
        },
      ],
      include: {
        lines: {
          include: {
            item: {
              include: {
                model: {
                  select: {
                    name: true,
                    vendor: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const rows: unknown[][] = [
      [
        "ID акта",
        "Тип акта",
        "Дата акта",
        "Водитель",
        "Контрагент",
        "Номер документа",
        "ID позиции",
        "Модель",
        "Категория",
        "Состояние",
        "Примечание акта",
      ],
    ];

    for (const transfer of transfers) {
      for (const line of transfer.lines) {
        rows.push([
          transfer.id,
          TRANSFER_TYPE_LABELS[transfer.type],
          formatDateTime(transfer.occurredAt),
          transfer.driverName ?? "",
          transfer.contractor ?? "",
          transfer.documentNumber ?? "",
          line.itemId,

          // Используем исторические снимки, а не текущие данные модели.
          line.snapshotModelName,
          CATEGORY_LABELS[line.snapshotCategory],
          CONDITION_LABELS[line.snapshotCondition],
          transfer.notes ?? "",
        ]);
      }
    }

    const filename = `transfers-${format(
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

    console.error("[export:transfers]", error);

    return new Response("Internal Server Error", {
      status: 500,
    });
  }
}