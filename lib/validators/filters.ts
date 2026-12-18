// lib/validators/filters.ts

import { z } from "zod";

import type {
  PartCategory as PrismaPartCategory,
  PartCondition as PrismaPartCondition,
  PartStatus as PrismaPartStatus,
  TransferType as PrismaTransferType,
} from "@/app/generated/prisma/enums";

import { emptyToUndefined } from "@/lib/validators/helpers";

const partStatusValues = [
  "ON_SHELF",
  "IN_REPAIR_BOX",
  "IN_REPAIR",
  "WRITTEN_OFF",
] as const satisfies readonly PrismaPartStatus[];

const partCategoryValues = [
  "CARTRIDGE",
  "DRUM",
  "FUSER",
  "DEVELOPER",
  "OTHER",
] as const satisfies readonly PrismaPartCategory[];

const partConditionValues = [
  "NEW",
  "REFILLED",
  "USED",
] as const satisfies readonly PrismaPartCondition[];

const transferTypeValues = [
  "TO_REPAIR",
  "FROM_REPAIR",
  "WRITE_OFF",
  "ADJUST",
] as const satisfies readonly PrismaTransferType[];

const optionalString = (maxLength: number) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().max(
      maxLength,
      `Максимум ${maxLength} символов`,
    ).optional(),
  );

const optionalDate = z.preprocess(
  emptyToUndefined,
  z.coerce.date().optional(),
);

const optionalStatus = z.preprocess(
  emptyToUndefined,
  z.enum(partStatusValues).optional(),
);

const optionalCategory = z.preprocess(
  emptyToUndefined,
  z.enum(partCategoryValues).optional(),
);

const optionalCondition = z.preprocess(
  emptyToUndefined,
  z.enum(partConditionValues).optional(),
);

const optionalTransferType = z.preprocess(
  emptyToUndefined,
  z.enum(transferTypeValues).optional(),
);

/**
 * Проверяет правильность диапазона дат.
 */
function validateDateRange(
  data: { from?: Date; to?: Date },
  ctx: z.RefinementCtx,
): void {
  if (data.from && data.to && data.from > data.to) {
    ctx.addIssue({
      code: "custom",
      path: ["from"],
      message: "Дата начала не может быть позже даты окончания",
    });
  }
}

/**
 * Общая схема пагинации для списков.
 */
export const paginationSchema = z.object({
  limit: z.coerce
    .number()
    .int("Количество должно быть целым числом")
    .min(1, "Минимальное количество — 1")
    .max(200, "Максимальное количество — 200")
    .default(50),

  cursor: optionalString(200),
});

/**
 * Фильтры истории перемещений комплектующих.
 */
export const movementFilterSchema = paginationSchema
  .extend({
    from: optionalDate,

    to: optionalDate,

    modelId: optionalString(100),

    status: optionalStatus,
  })
  .superRefine(validateDateRange);

/**
 * Фильтры складских актов.
 */
export const transferFilterSchema = paginationSchema
  .extend({
    type: optionalTransferType,

    from: optionalDate,

    to: optionalDate,

    contractor: optionalString(120),

    search: optionalString(120),
  })
  .superRefine(validateDateRange);

/**
 * Фильтры списка комплектующих.
 */
export const partItemFilterSchema = paginationSchema
  .extend({
    status: optionalStatus,

    modelId: optionalString(100),

    category: optionalCategory,

    condition: optionalCondition,

    search: optionalString(120),
  });

/**
 * Тип данных пагинации.
 */
export type PaginationInput = z.infer<
  typeof paginationSchema
>;

/**
 * Тип фильтров истории перемещений.
 */
export type MovementFilterInput = z.infer<
  typeof movementFilterSchema
>;

/**
 * Тип фильтров складских актов.
 */
export type TransferFilterInput = z.infer<
  typeof transferFilterSchema
>;

/**
 * Тип фильтров комплектующих.
 */
export type PartItemFilterInput = z.infer<
  typeof partItemFilterSchema
>;