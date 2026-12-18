import { z } from "zod";

import type { TransferType as PrismaTransferType } from "@/app/generated/prisma/enums";

import { emptyToUndefined } from "@/lib/validators/helpers";

const transferTypeValues = [
  "TO_REPAIR",
  "FROM_REPAIR",
  "WRITE_OFF",
  "ADJUST",
] as const satisfies readonly PrismaTransferType[];

/**
 * Схема типов складских операций.
 */
export const transferTypeSchema = z.enum(transferTypeValues);

/**
 * Схема создания акта перемещения или списания.
 */
export const createTransferSchema = z
  .object({
    type: transferTypeSchema,

    occurredAt: z.coerce.date().default(() => new Date()),

    driverName: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(120, "Максимум 120 символов").optional(),
    ),

    contractor: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(120, "Максимум 120 символов").optional(),
    ),

    documentNumber: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(60, "Максимум 60 символов").optional(),
    ),

    notes: z.preprocess(
      emptyToUndefined,
      z.string().trim().max(2000, "Максимум 2000 символов").optional(),
    ),

    itemIds: z
      .array(
        z.string().trim().min(1, "Некорректный идентификатор позиции"),
      )
      .min(1, "Выберите хотя бы одну позицию"),
  })
  .superRefine((data, ctx) => {
    // Для актов отправки и поступления из ремонта нужен водитель.
    if (
      (data.type === "TO_REPAIR" || data.type === "FROM_REPAIR") &&
      !data.driverName
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["driverName"],
        message: "Укажите ФИО водителя",
      });
    }

    // Одна и та же единица не должна повторяться в одном акте.
    const uniqueItemIds = new Set(data.itemIds);

    if (uniqueItemIds.size !== data.itemIds.length) {
      ctx.addIssue({
        code: "custom",
        path: ["itemIds"],
        message: "Позиции не должны повторяться",
      });
    }
  });

/**
 * Тип данных для создания складского акта.
 */
export type CreateTransferInput = z.infer<
  typeof createTransferSchema
>;