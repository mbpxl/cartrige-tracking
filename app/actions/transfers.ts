"use server";

// app/actions/transfers.ts

import { revalidatePath } from "next/cache";

import {
  PartStatus,
  TransferType,
} from "@/app/generated/prisma/enums";

import type { Prisma } from "@/app/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guards";

import {
  ok,
  fail,
  fromZodError,
  type ActionResult,
} from "@/lib/action-result";

import {
  createTransferSchema,
  type CreateTransferInput,
} from "@/lib/validators/transfer";

/**
 * Тип поддерживаемых актов, исключая ADJUST.
 */
type SupportedTransferType = Exclude<TransferType, "ADJUST">;

/**
 * Детерминированные причины движений для каждого типа акта.
 */
const REASON_MAP: Record<SupportedTransferType, string> = {
  TO_REPAIR: "transfer: to repair",
  FROM_REPAIR: "transfer: from repair",
  WRITE_OFF: "transfer: write off",
};

/**
 * Тип комплектующего, загруженного вместе с краткой информацией о модели.
 */
type TransferItem = Prisma.PartItemGetPayload<{
  include: {
    model: {
      select: {
        id: true;
        name: true;
        category: true;
      };
    };
  };
}>;

/**
 * Проверяет допустимость статусов комплектующих для конкретного акта.
 * Если хотя бы одна позиция не подходит, операция целиком отклоняется.
 */
function validateItemsForTransferType(
  type: TransferType,
  items: TransferItem[],
): { ok: true } | { ok: false; error: string } {
  let invalidItems: TransferItem[] = [];
  let errorMessage = "";

  switch (type) {
    case TransferType.TO_REPAIR:
      invalidItems = items.filter(
        (item) => item.status !== PartStatus.IN_REPAIR_BOX,
      );

      errorMessage =
        "В акт TO_REPAIR можно включить только позиции из коробки (статус «В коробке»).";
      break;

    case TransferType.FROM_REPAIR:
      invalidItems = items.filter(
        (item) => item.status !== PartStatus.IN_REPAIR,
      );

      errorMessage =
        "В акт FROM_REPAIR можно включить только позиции, находящиеся в ремонте.";
      break;

    case TransferType.WRITE_OFF:
      invalidItems = items.filter(
        (item) => item.status === PartStatus.WRITTEN_OFF,
      );

      errorMessage =
        "В акт WRITE_OFF нельзя включить уже списанные позиции.";
      break;

    case TransferType.ADJUST:
      return {
        ok: false,
        error: "Тип акта ADJUST пока не поддерживается",
      };
  }

  if (invalidItems.length > 0) {
    // Показываем не более трёх идентификаторов для удобства пользователя.
    const identifiers = invalidItems
      .slice(0, 3)
      .map((item) => item.serialNumber || item.id);

    const remaining = invalidItems.length - identifiers.length;

    const identifiersText = [
      ...identifiers,
      ...(remaining > 0 ? [`и ещё ${remaining}`] : []),
    ].join(", ");

    return {
      ok: false,
      error:
        `${errorMessage} ` +
        `Неподходящих позиций: ${invalidItems.length}. ` +
        `Идентификаторы: ${identifiersText}`,
    };
  }

  return { ok: true };
}

/**
 * Определяет итоговый статус комплектующих после выполнения акта.
 * Возвращает null для неподдерживаемых типов операций.
 */
function getTargetStatus(type: TransferType): PartStatus | null {
  switch (type) {
    case TransferType.TO_REPAIR:
      return PartStatus.IN_REPAIR;

    case TransferType.FROM_REPAIR:
      return PartStatus.ON_SHELF;

    case TransferType.WRITE_OFF:
      return PartStatus.WRITTEN_OFF;

    case TransferType.ADJUST:
      return null;
  }
}

/**
 * Внутренняя ошибка для ситуации, когда статус позиции изменился
 * между первоначальной проверкой и обновлением внутри транзакции.
 */
class TransferStatusConflictError extends Error {
  constructor() {
    super("Статус одной или нескольких позиций изменился. Обновите список и повторите операцию.");
    this.name = "TransferStatusConflictError";
  }
}

/**
 * Создаёт складской акт отправки в ремонт, поступления из ремонта
 * или списания. Атомарно создаёт строки акта, обновляет статусы
 * комплектующих и записывает соответствующие движения.
 *
 * Удаление актов не предусмотрено, поскольку они являются частью
 * истории складского учёта.
 */
export async function createTransfer(
  input: CreateTransferInput,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireAdmin();

  try {
    // 1. Валидация входных данных.
    const parsed = createTransferSchema.safeParse(input);

    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const {
      type,
      occurredAt,
      driverName,
      contractor,
      documentNumber,
      notes,
      itemIds,
    } = parsed.data;

    // 2. Проверяем поддержку типа акта до обращения к базе.
    if (type === TransferType.ADJUST) {
      return fail("Тип акта ADJUST пока не поддерживается");
    }

    // 3. Определяем итоговый статус.
    const targetStatus = getTargetStatus(type);

    if (!targetStatus) {
      return fail("Неизвестный тип акта");
    }

    const reason = REASON_MAP[type];

    // 4. Загружаем все позиции одним запросом.
    const items = await prisma.partItem.findMany({
      where: {
        id: {
          in: itemIds,
        },
      },
      include: {
        model: {
          select: {
            id: true,
            name: true,
            category: true,
          },
        },
      },
    });

    // Проверяем, что найдены все запрошенные позиции.
    if (items.length !== itemIds.length) {
      const foundIds = new Set(items.map((item) => item.id));

      const missing = itemIds.filter(
        (id) => !foundIds.has(id),
      );

      const displayedMissing = missing.slice(0, 3);
      const remaining = missing.length - displayedMissing.length;

      const missingText = [
        ...displayedMissing,
        ...(remaining > 0 ? [`и ещё ${remaining}`] : []),
      ].join(", ");

      return fail(`Позиции не найдены: ${missingText}`);
    }

    // 5. Проверяем допустимость текущих статусов.
    const validation = validateItemsForTransferType(type, items);

    if (!validation.ok) {
      return fail(validation.error);
    }

    // 6. Создаём акт и все связанные записи в одной транзакции.
    const transfer = await prisma.$transaction(
      async (tx) => {
        /*
         * Защита от конкурентного изменения статусов.
         * Обновляем только те позиции, у которых статус всё ещё
         * соответствует первоначально прочитанному значению.
         *
         * Если хотя бы одна позиция изменилась после проверки,
         * транзакция прерывается целиком, без частичного списания
         * или отправки в ремонт.
         */
        const updatedItems = await tx.partItem.updateMany({
          where: {
            OR: items.map((item) => ({
              id: item.id,
              status: item.status,
            })),
          },
          data: {
            status: targetStatus,
          },
        });

        if (updatedItems.count !== items.length) {
          throw new TransferStatusConflictError();
        }

        // Создаём основной акт.
        const createdTransfer = await tx.transfer.create({
          data: {
            type,
            occurredAt,
            driverName: driverName ?? null,
            contractor: contractor ?? null,
            documentNumber: documentNumber ?? null,
            notes: notes ?? null,
            createdBy: user.username,
          },
          select: {
            id: true,
          },
        });

        // Создаём строки акта с историческими снимками комплектующих.
        await tx.transferLine.createMany({
          data: items.map((item) => ({
            transferId: createdTransfer.id,
            itemId: item.id,
            snapshotModelName: item.model.name,
            snapshotCategory: item.model.category,
            snapshotCondition: item.condition,
          })),
        });

        // Записываем движения с индивидуальным исходным статусом.
        await tx.movement.createMany({
          data: items.map((item) => ({
            itemId: item.id,
            fromStatus: item.status,
            toStatus: targetStatus,
            reason,
            transferId: createdTransfer.id,
            createdBy: user.username,
          })),
        });

        return createdTransfer;
      },
      {
        maxWait: 10_000,
        timeout: 30_000,
      },
    );

    // 7. Обновляем кэш зависимых страниц после успешной транзакции.
    revalidatePath("/transfers");
    revalidatePath("/inventory");
    revalidatePath("/history");
    revalidatePath("/");
    revalidatePath("/models");

    return ok({
      id: transfer.id,
    });
  } catch (error: unknown) {
    if (error instanceof TransferStatusConflictError) {
      return fail(error.message);
    }

    console.error("[createTransfer]", error);

    return fail("Не удалось создать акт. Попробуйте ещё раз.");
  }
}