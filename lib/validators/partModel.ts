import { z } from "zod";

import type { PartCategory as PrismaPartCategory } from "@/app/generated/prisma/enums";

import { emptyToUndefined } from "@/lib/validators/helpers";

const partCategoryValues = [
  "CARTRIDGE",
  "DRUM",
  "FUSER",
  "DEVELOPER",
  "OTHER",
] as const satisfies readonly PrismaPartCategory[];

/**
 * Категории комплектующих.
 * Строковые значения совпадают с enum Prisma.
 */
export const partCategorySchema = z.enum(partCategoryValues);

/**
 * Схема создания модели комплектующего.
 */
export const createPartModelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Название модели обязательно")
    .max(120, "Максимум 120 символов"),

  category: partCategorySchema,

  vendor: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(60, "Максимум 60 символов").optional(),
  ),

  compatibleWith: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(500, "Максимум 500 символов").optional(),
  ),

  notes: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(1000, "Максимум 1000 символов").optional(),
  ),
});

/**
 * Схема частичного обновления модели.
 * Все поля создания становятся необязательными.
 */
export const updatePartModelSchema = createPartModelSchema.partial();

/**
 * Тип данных для создания модели комплектующего.
 */
export type CreatePartModelInput = z.infer<
  typeof createPartModelSchema
>;

/**
 * Тип данных для обновления модели комплектующего.
 */
export type UpdatePartModelInput = z.infer<
  typeof updatePartModelSchema
>;