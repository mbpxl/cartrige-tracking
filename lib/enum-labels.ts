// lib/enum-labels.ts

import type {
  PartCategory,
  PartCondition,
  PartStatus,
  TransferType,
} from "@/app/generated/prisma/enums";

/**
 * Человекочитаемые названия категорий комплектующих.
 */
export const CATEGORY_LABELS: Record<PartCategory, string> = {
  CARTRIDGE: "Картридж",
  DRUM: "Фотобарабан",
  FUSER: "Печка",
  DEVELOPER: "Девелопер",
  OTHER: "Другое",
};

/**
 * Человекочитаемые названия состояний комплектующих.
 */
export const CONDITION_LABELS: Record<PartCondition, string> = {
  NEW: "Новая",
  REFILLED: "Заправленная",
  USED: "Б/у",
};

/**
 * Человекочитаемые названия складских статусов.
 */
export const STATUS_LABELS: Record<PartStatus, string> = {
  ON_SHELF: "На стеллаже",
  IN_REPAIR_BOX: "В коробке",
  IN_REPAIR: "В ремонте",
  WRITTEN_OFF: "Списана",
};

/**
 * Человекочитаемые названия типов складских актов.
 */
export const TRANSFER_TYPE_LABELS: Record<TransferType, string> = {
  TO_REPAIR: "Отправка в ремонт",
  FROM_REPAIR: "Поступление из ремонта",
  WRITE_OFF: "Списание",
  ADJUST: "Корректировка",
};