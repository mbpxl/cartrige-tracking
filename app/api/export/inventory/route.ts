// app/api/export/inventory/route.ts

import { format } from "date-fns";

import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth-guards";
import { formatDateTime } from "@/lib/utils";

import { csvResponse } from "@/lib/csv";

import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  STATUS_LABELS,
} from "@/lib/enum-labels";

/**
 * Экспортирует весь складской инвентарь в CSV.
 * Доступен всем авторизованным пользователям.
 */

export async function GET(): Promise<Response> {
  try {
    await requireUser();

    const items = await prisma.partItem.findMany({
      orderBy: [
        {
          status: "asc",
        },
        {
          createdAt: "desc",
        },
      ],
      include: {
        model: {
          select: {
            name: true,
            category: true,
            vendor: true,
          },
        },
      },
    });

    const rows: unknown[][] = [
      [
        "ID",
        "Модель",
        "Категория",
        "Вендор",
        "Состояние",
        "Статус",
        "Серийный номер",
        "Локация",
        "Заметки",
        "Создано",
        "Обновлено",
      ],
    ];

    for (const item of items) {
      rows.push([
        item.id,
        item.model.name,
        CATEGORY_LABELS[item.model.category],
        item.model.vendor ?? "",
        CONDITION_LABELS[item.condition],
        STATUS_LABELS[item.status],
        item.serialNumber ?? "",
        item.location ?? "",
        item.notes ?? "",
        formatDateTime(item.createdAt),
        formatDateTime(item.updatedAt),
      ]);
    }

    const filename = `inventory-${format(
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

    console.error("[export:inventory]", error);

    return new Response("Internal Server Error", {
      status: 500,
    });
  }
}