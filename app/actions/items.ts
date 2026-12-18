
"use server";

// app/actions/items.ts

import { revalidatePath } from "next/cache";

import { PartStatus } from "@/app/generated/prisma/enums";
import type { PartCondition } from "@/app/generated/prisma/enums";
import { Prisma } from "@/app/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-guards";
import { formatPlural } from "@/lib/utils";

import {
  ok,
  fail,
  fromZodError,
  type ActionResult,
} from "@/lib/action-result";

import {
  createPartItemSchema,
  createManyPartItemsSchema,
  updatePartItemSchema,
  changeItemStatusSchema,
  type CreatePartItemInput,
  type CreateManyPartItemsInput,
  type UpdatePartItemInput,
  type ChangeItemStatusInput,
} from "@/lib/validators/partItem";

/**
 * Принудительно устанавливает состояние USED для позиций,
 * находящихся в коробке или в ремонте.
 */
function normalizeConditionForStatus(
  status: PartStatus,
  condition: PartCondition,
): PartCondition {
  if (
    status === PartStatus.IN_REPAIR_BOX ||
    status === PartStatus.IN_REPAIR
  ) {
    return "USED";
  }

  return condition;
}

/**
 * Проверяет допустимость ручного перехода комплектующего между статусами.
 * Переходы, требующие оформления складского акта, запрещены.
 */
function validateStatusTransition(
  from: PartStatus,
  to: PartStatus,
): { ok: true } | { ok: false; error: string } {
  // Списанную позицию нельзя перемещать или восстанавливать.
  if (from === PartStatus.WRITTEN_OFF) {
    return {
      ok: false,
      error: "Позиция списана — изменение статуса невозможно",
    };
  }

  // Повторная установка того же статуса не имеет смысла.
  if (from === to) {
    return {
      ok: false,
      error: "Позиция уже в этом статусе",
    };
  }

  // Отправка в ремонт обязательно оформляется актом TO_REPAIR.
  if (
    from === PartStatus.IN_REPAIR_BOX &&
    to === PartStatus.IN_REPAIR
  ) {
    return {
      ok: false,
      error: "Отправка в ремонт выполняется через акт (создайте акт TO_REPAIR)",
    };
  }

  // Возврат из ремонта обязательно оформляется актом FROM_REPAIR.
  if (
    from === PartStatus.IN_REPAIR &&
    to === PartStatus.ON_SHELF
  ) {
    return {
      ok: false,
      error: "Возврат из ремонта выполняется через акт (создайте акт FROM_REPAIR)",
    };
  }

  // Любые другие ручные изменения для позиции в ремонте запрещены.
  if (from === PartStatus.IN_REPAIR) {
    return {
      ok: false,
      error:
        "Позиция находится в ремонте — сначала оформите возврат через акт FROM_REPAIR",
    };
  }

  switch (from) {
    case PartStatus.ON_SHELF:
      if (
        to === PartStatus.IN_REPAIR_BOX ||
        to === PartStatus.WRITTEN_OFF
      ) {
        return { ok: true };
      }
      break;

    case PartStatus.IN_REPAIR_BOX:
      if (
        to === PartStatus.ON_SHELF ||
        to === PartStatus.WRITTEN_OFF
      ) {
        return { ok: true };
      }
      break;

    //@ts-ignore
    case PartStatus.IN_REPAIR:
    //@ts-ignore
    case PartStatus.WRITTEN_OFF:
      break;
  }

  return {
    ok: false,
    error: "Недопустимый переход статуса",
  };
}

/**
 * Возвращает причину ручного изменения статуса по таблице переходов.
 * Вызывается только после успешной проверки validateStatusTransition.
 */
function defaultReasonForTransition(
  from: PartStatus,
  to: PartStatus,
): string {
  if (
    from === PartStatus.ON_SHELF &&
    to === PartStatus.IN_REPAIR_BOX
  ) {
    return "manual: to repair box";
  }

  if (
    from === PartStatus.ON_SHELF &&
    to === PartStatus.WRITTEN_OFF
  ) {
    return "manual: write off";
  }

  if (
    from === PartStatus.IN_REPAIR_BOX &&
    to === PartStatus.ON_SHELF
  ) {
    return "manual: return to shelf";
  }

  if (
    from === PartStatus.IN_REPAIR_BOX &&
    to === PartStatus.WRITTEN_OFF
  ) {
    return "manual: write off from box";
  }

  // Защитное значение: при корректной работе сюда попасть нельзя.
  return "manual: status change";
}

/**
 * Создаёт одну единицу комплектующего на складе.
 * Автоматически записывает движение с начальным статусом.
 */
export async function createPartItem(
  input: CreatePartItemInput,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireAdmin();

  try {
    const parsed = createPartItemSchema.safeParse(input);

    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const initialStatus =
      parsed.data.initialStatus ?? PartStatus.ON_SHELF;

    const finalCondition = normalizeConditionForStatus(
      initialStatus,
      parsed.data.condition,
    );

    // Проверяем существование модели.
    const model = await prisma.partModel.findUnique({
      where: {
        id: parsed.data.modelId,
      },
      select: {
        id: true,
      },
    });

    if (!model) {
      return fail("Модель не найдена");
    }

    // Создание позиции и начального движения выполняется атомарно.
    const created = await prisma.$transaction(async (tx) => {
      const item = await tx.partItem.create({
        data: {
          modelId: parsed.data.modelId,
          condition: finalCondition,
          serialNumber: parsed.data.serialNumber,
          location: parsed.data.location,
          notes: parsed.data.notes,
          status: initialStatus,
        },
        select: {
          id: true,
        },
      });

      await tx.movement.create({
        data: {
          itemId: item.id,
          fromStatus: null,
          toStatus: initialStatus,
          reason: "created",
          createdBy: user.username,
        },
      });

      return item;
    });

    revalidatePath("/inventory");
    revalidatePath("/");
    revalidatePath("/models");

    return ok({
      id: created.id,
    });
  } catch (error: unknown) {
    console.error("[createPartItem]", error);

    return fail("Не удалось создать позицию. Попробуйте ещё раз.");
  }
}

/**
 * Массово добавляет комплектующие одной модели на склад.
 * Для каждой созданной единицы записывает начальное движение.
 */
export async function createManyPartItems(
  input: CreateManyPartItemsInput,
): Promise<ActionResult<{ ids: string[]; count: number }>> {
  const user = await requireAdmin();

  try {
    const parsed = createManyPartItemsSchema.safeParse(input);

    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const initialStatus =
      parsed.data.initialStatus ?? PartStatus.ON_SHELF;

    const finalCondition = normalizeConditionForStatus(
      initialStatus,
      parsed.data.condition,
    );

    // Проверяем существование модели.
    const model = await prisma.partModel.findUnique({
      where: {
        id: parsed.data.modelId,
      },
      select: {
        id: true,
      },
    });

    if (!model) {
      return fail("Модель не найдена");
    }

    const { modelId, quantity, location, notes } = parsed.data;

    // Все позиции и движения создаются в одной транзакции.
    const result = await prisma.$transaction(
      async (tx) => {
        const ids: string[] = [];

        for (let i = 0; i < quantity; i++) {
          const created = await tx.partItem.create({
            data: {
              modelId,
              condition: finalCondition,
              serialNumber: null,
              location,
              notes,
              status: initialStatus,
            },
            select: {
              id: true,
            },
          });

          await tx.movement.create({
            data: {
              itemId: created.id,
              fromStatus: null,
              toStatus: initialStatus,
              reason: "created (bulk)",
              createdBy: user.username,
            },
          });

          ids.push(created.id);
        }

        return {
          ids,
          count: ids.length,
        };
      },
      {
        maxWait: 10_000,
        timeout: 30_000,
      },
    );

    revalidatePath("/inventory");
    revalidatePath("/");
    revalidatePath("/models");

    return ok(result);
  } catch (error: unknown) {
    console.error("[createManyPartItems]", error);

    return fail("Не удалось добавить позиции. Попробуйте ещё раз.");
  }
}

/**
 * Обновляет характеристики комплектующего без изменения его статуса.
 * Доступ разрешён только администраторам.
 */
export async function updatePartItem(
  id: string,
  input: UpdatePartItemInput,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();

  try {
    const normalizedId = id.trim();

    if (!normalizedId) {
      return fail("Не указан идентификатор позиции");
    }

    const parsed = updatePartItemSchema.safeParse(input);

    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    // Проверяем существование позиции и её текущий статус.
    const existing = await prisma.partItem.findUnique({
      where: {
        id: normalizedId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!existing) {
      return fail("Позиция не найдена");
    }

    // Для коробки и ремонта допускается только состояние USED.
    if (
      (
        existing.status === PartStatus.IN_REPAIR_BOX ||
        existing.status === PartStatus.IN_REPAIR
      ) &&
      parsed.data.condition !== undefined &&
      parsed.data.condition !== "USED"
    ) {
      return fail(
        "Для позиции в коробке или в ремонте состояние может быть только «Б/у»",
        {
          condition: [
            "Недопустимое состояние для этого статуса",
          ],
        },
      );
    }

    await prisma.partItem.update({
      where: {
        id: normalizedId,
      },
      data: parsed.data,
    });

    revalidatePath("/inventory");
    revalidatePath("/");

    return ok({
      id: normalizedId,
    });
  } catch (error: unknown) {
    console.error("[updatePartItem]", error);

    return fail("Не удалось обновить позицию. Попробуйте ещё раз.");
  }
}

/**
 * Выполняет ручную смену статуса комплектующего.
 *
 * Разрешены только ручные переходы, не требующие оформления акта.
 * Для каждого изменения создаётся Movement без связанного Transfer.
 */
export async function changeItemStatus(
  input: ChangeItemStatusInput,
): Promise<
  ActionResult<{
    id: string;
    fromStatus: PartStatus;
    toStatus: PartStatus;
  }>
> {
  const user = await requireAdmin();

  try {
    const parsed = changeItemStatusSchema.safeParse(input);

    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const { itemId, toStatus } = parsed.data;

    // Находим позицию и получаем её текущий статус и состояние.
    const item = await prisma.partItem.findUnique({
      where: {
        id: itemId,
      },
      select: {
        id: true,
        status: true,
        condition: true,
      },
    });

    if (!item) {
      return fail("Позиция не найдена");
    }

    const fromStatus = item.status;

    // Не разрешаем обходить акты TO_REPAIR и FROM_REPAIR.
    const transition = validateStatusTransition(
      fromStatus,
      toStatus,
    );

    if (!transition.ok) {
      return fail(transition.error);
    }

    const reason =
      parsed.data.reason?.trim() ||
      defaultReasonForTransition(fromStatus, toStatus);

    const finalCondition = normalizeConditionForStatus(
      toStatus,
      item.condition,
    );

    // Обновление статуса, состояния и запись истории должны быть атомарными.
    await prisma.$transaction(async (tx) => {
      await tx.partItem.update({
        where: {
          id: item.id,
        },
        data: {
          status: toStatus,
          condition: finalCondition,
        },
      });

      await tx.movement.create({
        data: {
          itemId: item.id,
          fromStatus,
          toStatus,
          reason,
          transferId: null,
          createdBy: user.username,
        },
      });
    });

    revalidatePath("/inventory");
    revalidatePath("/");
    revalidatePath("/history");
    revalidatePath("/models");

    return ok({
      id: item.id,
      fromStatus,
      toStatus,
    });
  } catch (error: unknown) {
    console.error("[changeItemStatus]", error);

    return fail("Не удалось изменить статус. Попробуйте ещё раз.");
  }
}

/**
 * Удаляет комплектующее, если оно не участвует ни в одном акте.
 * Связанные движения удаляются каскадно согласно Prisma-схеме.
 */
export async function deletePartItem(
  id: string,
): Promise<ActionResult<void>> {
  await requireAdmin();

  try {
    const normalizedId = id.trim();

    if (!normalizedId) {
      return fail("Не указан идентификатор позиции");
    }

    // Проверяем существование позиции и количество связанных записей.
    const existing = await prisma.partItem.findUnique({
      where: {
        id: normalizedId,
      },
      include: {
        _count: {
          select: {
            transferLines: true,
            movements: true,
          },
        },
      },
    });

    if (!existing) {
      return fail("Позиция не найдена");
    }

    const transferLinesCount = existing._count.transferLines;

    // Удаление запрещено, если позиция участвовала хотя бы в одном акте.
    if (transferLinesCount > 0) {
      return fail(
        `Нельзя удалить позицию: она участвует в ${formatPlural(
          transferLinesCount,
          ["акте", "актах", "актах"],
        )}. Вместо удаления — спишите её.`,
      );
    }

    // В схеме Movement.item имеет onDelete: Cascade,
    // поэтому связанные движения удалятся автоматически.
    await prisma.partItem.delete({
      where: {
        id: normalizedId,
      },
    });

    revalidatePath("/inventory");
    revalidatePath("/");
    revalidatePath("/history");
    revalidatePath("/models");

    return ok<void>(undefined);
  } catch (error: unknown) {
    // P2003 — нарушение внешнего ключа.
    // Возможна гонка, если акт был создан после проверки transferLines.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return fail("Нельзя удалить позицию: есть связанные записи");
    }

    console.error("[deletePartItem]", error);

    return fail("Не удалось удалить позицию. Попробуйте ещё раз.");
  }
}
