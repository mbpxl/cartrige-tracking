// lib/queries/types.ts

import type {
  PartCategory,
  PartCondition,
  PartStatus,
  TransferType,
} from "@/app/generated/prisma/enums";

/**
 * Краткая информация о модели комплектующего.
 */
export type PartModelSummary = {
  id: string;
  name: string;
  category: PartCategory;
  vendor: string | null;
};

/**
 * Краткая информация о складском акте.
 */
export type TransferSummary = {
  id: string;
  type: TransferType;
  occurredAt: Date;
  driverName: string | null;
  contractor: string | null;
  documentNumber: string | null;
  linesCount: number;
};

/**
 * Количество комплектующих по каждому статусу.
 */
export type StatusCounts = {
  ON_SHELF: number;
  IN_REPAIR_BOX: number;
  IN_REPAIR: number;
  WRITTEN_OFF: number;
};

/**
 * Распределение комплектующих по категориям и статусам.
 */
export type CategoryStatusBreakdown = Record<
  PartCategory,
  Record<PartStatus, number>
>;

/**
 * Полная статистика для главной страницы приложения.
 */
export type DashboardStats = {
  counts: StatusCounts;
  byCategory: CategoryStatusBreakdown;
  sentLast30Days: number;
  pendingInBoxOlderThan14Days: number;
  recentTransfers: TransferSummary[];
  dailySent: Array<{
    date: string;
    count: number;
  }>;
};

/**
 * Универсальный тип результата постраничной выборки.
 */
export type Paginated<T> = {
  items: T[];
  nextCursor: string | null;
};

/**
 * Модель комплектующего с агрегированными количествами.
 */
export type PartModelListItem = {
  id: string;
  name: string;
  category: PartCategory;
  vendor: string | null;
  compatibleWith: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  counts: {
    onShelf: number;
    inBox: number;
    inRepair: number;
    writtenOff: number;
  };
};

/**
 * Единица комплектующего с краткой информацией о модели.
 */
export type PartItemListItem = {
  id: string;
  modelId: string;
  condition: PartCondition;
  status: PartStatus;
  serialNumber: string | null;
  location: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  model: PartModelSummary;
};

/**
 * Складской акт с информацией о создавшем его пользователе.
 */
export type TransferListItem = TransferSummary & {
  createdBy: string | null;
};

/**
 * Полная информация об акте вместе со всеми его позициями.
 */
export type TransferDetail = TransferListItem & {
  notes: string | null;
  lines: Array<{
    id: string;
    itemId: string;
    snapshotModelName: string;
    snapshotCategory: PartCategory;
    snapshotCondition: PartCondition;
    item: PartItemListItem;
  }>;
};

/**
 * Движение комплектующего с информацией о позиции и связанном акте.
 */
export type MovementListItem = {
  id: string;
  createdAt: Date;
  fromStatus: PartStatus | null;
  toStatus: PartStatus;
  reason: string | null;
  itemId: string;
  item: {
    id: string;
    modelId: string;
    model: PartModelSummary;
    condition: PartCondition;
  };
  transfer: {
    id: string;
    type: TransferType;
    occurredAt: Date;
    documentNumber: string | null;
  } | null;
};