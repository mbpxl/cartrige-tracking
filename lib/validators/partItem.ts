
import { z } from "zod";

import type {
  PartCondition as PrismaPartCondition,
  PartStatus as PrismaPartStatus,
} from "@/app/generated/prisma/enums";

import { emptyToUndefined } from "@/lib/validators/helpers";

const partConditionValues = [
  "NEW",
  "REFILLED",
  "USED",
] as const satisfies readonly PrismaPartCondition[];

const partStatusValues = [
  "ON_SHELF",
  "IN_REPAIR_BOX",
  "IN_REPAIR",
  "WRITTEN_OFF",
] as const satisfies readonly PrismaPartStatus[];

/**
 * Схема состояния комплектующего.
 */
export const partConditionSchema = z.enum(partConditionValues);

/**
 * Схема статуса комплектующего.
 */
export const partStatusSchema = z.enum(partStatusValues);

/**
 * Схема создания одной единицы комплектующего.
 */
export const createPartItemSchema = z.object({
  modelId: z
    .string()
    .trim()
    .min(1, "Выберите модель комплектующего"),

  // Принудительное USED для IN_REPAIR_BOX/IN_REPAIR выполняется в server action.
  condition: partConditionSchema.default("REFILLED"),

  initialStatus: partStatusSchema.optional(),

  serialNumber: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(120, "Максимум 120 символов").optional(),
  ),

  location: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(120, "Максимум 120 символов").optional(),
  ),

  notes: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(1000, "Максимум 1000 символов").optional(),
  ),
});

/**
 * Схема массового добавления комплектующих на склад.
 */
export const createManyPartItemsSchema = z.object({
  modelId: z
    .string()
    .trim()
    .min(1, "Выберите модель комплектующего"),

  quantity: z.coerce
    .number()
    .int("Количество должно быть целым числом")
    .min(1, "Минимальное количество — 1")
    .max(100, "Максимальное количество — 100"),

  // Принудительное USED для IN_REPAIR_BOX/IN_REPAIR выполняется в server action.
  condition: partConditionSchema.default("REFILLED"),

  initialStatus: partStatusSchema.optional(),

  location: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(120, "Максимум 120 символов").optional(),
  ),

  notes: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(1000, "Максимум 1000 символов").optional(),
  ),
});

/**
 * Схема частичного обновления комплектующего.
 * modelId нельзя менять при обычном редактировании единицы.
 */
// Проверка соответствия condition текущему статусу выполняется в server action.
export const updatePartItemSchema = createPartItemSchema
  .omit({
    modelId: true,
    initialStatus: true,
  })
  .partial();

/**
 * Схема ручного изменения статуса комплектующего.
 */
export const changeItemStatusSchema = z.object({
  itemId: z
    .string()
    .trim()
    .min(1, "Не указано комплектующее"),

  toStatus: partStatusSchema,

  reason: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(500, "Максимум 500 символов").optional(),
  ),
});

/**
 * Тип данных для создания комплектующего.
 */
export type CreatePartItemInput = z.infer<
  typeof createPartItemSchema
>;

/**
 * Тип данных для массового создания комплектующих.
 */
export type CreateManyPartItemsInput = z.infer<
  typeof createManyPartItemsSchema
>;

/**
 * Тип данных для обновления комплектующего.
 */
export type UpdatePartItemInput = z.infer<
  typeof updatePartItemSchema
>;

/**
 * Тип данных для ручного изменения статуса.
 */
export type ChangeItemStatusInput = z.infer<
  typeof changeItemStatusSchema
>;
