"use server";

import { revalidatePath } from "next/cache";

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
  createPartModelSchema,
  updatePartModelSchema,
  type CreatePartModelInput,
  type UpdatePartModelInput,
} from "@/lib/validators/partModel";

/**
 * Создаёт новую модель комплектующего.
 * Доступ разрешён только администраторам.
 */
export async function createPartModel(
  input: CreatePartModelInput,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();

  try {
    // Проверяем входные данные.
    const parsed = createPartModelSchema.safeParse(input);

    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    // Проверяем, существует ли модель с таким названием в категории.
    const existing = await prisma.partModel.findFirst({
      where: {
        name: parsed.data.name,
        category: parsed.data.category,
      },
      select: {
        id: true,
      },
    });

    if (existing) {
      return fail(
        "Модель с таким названием уже существует в этой категории",
        {
          name: ["Модель с таким названием уже есть"],
        },
      );
    }

    const created = await prisma.partModel.create({
      data: parsed.data,
      select: {
        id: true,
      },
    });

    revalidatePath("/models");
    revalidatePath("/");

    return ok({
      id: created.id,
    });
  } catch (error: unknown) {
    console.error("[createPartModel]", error);

    return fail("Не удалось создать модель. Попробуйте ещё раз.");
  }
}

/**
 * Обновляет существующую модель комплектующего.
 * Проверяет уникальность названия внутри категории.
 */
export async function updatePartModel(
  id: string,
  input: UpdatePartModelInput,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();

  try {
    if (!id.trim()) {
      return fail("Не указан идентификатор модели");
    }

    // Проверяем входные данные.
    const parsed = updatePartModelSchema.safeParse(input);

    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    // Проверяем существование модели.
    const existing = await prisma.partModel.findUnique({
      where: {
        id,
      },
    });

    if (!existing) {
      return fail("Модель не найдена");
    }

    // Если изменяется название или категория, проверяем,
    // не существует ли уже другая модель с такой комбинацией.
    if (
      parsed.data.name !== undefined ||
      parsed.data.category !== undefined
    ) {
      const duplicate = await prisma.partModel.findFirst({
        where: {
          name: parsed.data.name ?? existing.name,
          category: parsed.data.category ?? existing.category,
          id: {
            not: id,
          },
        },
        select: {
          id: true,
        },
      });

      if (duplicate) {
        return fail(
          "Модель с таким названием уже существует в этой категории",
          {
            name: ["Модель с таким названием уже есть"],
          },
        );
      }
    }

    await prisma.partModel.update({
      where: {
        id,
      },
      data: parsed.data,
    });

    revalidatePath("/models");
    revalidatePath("/");

    return ok({
      id,
    });
  } catch (error: unknown) {
    console.error("[updatePartModel]", error);

    return fail("Не удалось обновить модель. Попробуйте ещё раз.");
  }
}

/**
 * Удаляет модель комплектующего.
 * Удаление запрещено, если с моделью связаны складские единицы.
 */
export async function deletePartModel(
  id: string,
): Promise<ActionResult<void>> {
  await requireAdmin();

  try {
    if (!id.trim()) {
      return fail("Не указан идентификатор модели");
    }

    // Проверяем существование модели и количество связанных единиц.
    const existing = await prisma.partModel.findUnique({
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
    });

    if (!existing) {
      return fail("Модель не найдена");
    }

    const count = existing._count.items;

    if (count > 0) {
      return fail(
        `Нельзя удалить модель: с ней связано ${formatPlural(
          count,
          ["единица", "единицы", "единиц"],
        )}. Сначала удалите или переназначьте их.`,
      );
    }

    await prisma.partModel.delete({
      where: {
        id,
      },
    });

    revalidatePath("/models");
    revalidatePath("/");

    return ok<void>(undefined);
  } catch (error: unknown) {
    // P2003 — нарушение внешнего ключа.
    // Например, единица могла быть добавлена после проверки количества.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return fail(
        "Нельзя удалить модель: есть связанные единицы",
      );
    }

    console.error("[deletePartModel]", error);

    return fail("Не удалось удалить модель. Попробуйте ещё раз.");
  }
}