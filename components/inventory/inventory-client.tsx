
"use client";

// components/inventory/inventory-client.tsx

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import type {
  PartStatus,
  PartCategory,
  PartCondition,
} from "@/app/generated/prisma/enums";

import type {
  PartItemListItem,
  PartModelSummary,
  StatusCounts,
} from "@/lib/queries/types";

import { changeItemStatus } from "@/app/actions/items";

import {
  cn,
  formatPlural,
  truncate,
} from "@/lib/utils";

import {
  Search,
  SearchX,
  Plus,
  X,
  Pencil,
  Trash2,
  Package,
  Archive,
  PackageCheck,
  Layers,
  MapPin,
  ArrowLeftRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { StatusBadge } from "@/components/shared/status-badge";
import { ConditionBadge } from "@/components/shared/condition-badge";
import { CategoryBadge } from "@/components/shared/category-badge";

import { ItemFormDialog } from "@/components/inventory/item-form-dialog";
import { BulkAddDialog } from "@/components/inventory/bulk-add-dialog";
import { ItemDeleteDialog } from "@/components/inventory/item-delete-dialog";

type InventoryFilters = {
  status?: PartStatus;
  category?: PartCategory;
  condition?: PartCondition;
  modelId?: string;
  search?: string;
  cursor?: string;
};

type InventoryClientProps = {
  items: PartItemListItem[];
  nextCursor: string | null;
  counts: StatusCounts;
  models: PartModelSummary[];
  filters: InventoryFilters;
};

const CATEGORIES: Array<{
  value: PartCategory;
  label: string;
}> = [
    { value: "CARTRIDGE", label: "Картридж" },
    { value: "DRUM", label: "Фотобарабан" },
    { value: "FUSER", label: "Печка" },
    { value: "DEVELOPER", label: "Девелопер" },
    { value: "OTHER", label: "Другое" },
  ];

const CONDITIONS: Array<{
  value: PartCondition;
  label: string;
}> = [
    { value: "NEW", label: "Новая" },
    { value: "REFILLED", label: "Заправленная" },
    { value: "USED", label: "Б/у" },
  ];

const STATUS_TABS: Array<{
  value: PartStatus | undefined;
  label: string;
}> = [
    { value: undefined, label: "Все" },
    { value: "ON_SHELF", label: "На стеллаже" },
    { value: "IN_REPAIR_BOX", label: "В коробке" },
    { value: "IN_REPAIR", label: "В ремонте" },
    { value: "WRITTEN_OFF", label: "Списано" },
  ];

const SELECT_CLASS =
  "rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

const CHECKBOX_CLASS =
  "h-4 w-4 cursor-pointer rounded border-zinc-300 accent-indigo-600";

/**
 * Проверяет, нужно ли скрывать бейдж состояния для позиции.
 *
 * Для позиций в коробке и ремонте состояние автоматически
 * считается USED и отдельно в интерфейсе не отображается.
 */
function shouldHideConditionBadge(status: PartStatus): boolean {
  return (
    status === "IN_REPAIR_BOX" ||
    status === "IN_REPAIR"
  );
}

/**
 * Клиентский интерфейс инвентаря.
 * Поддерживает фильтрацию, поиск, пагинацию, массовые операции и CRUD.
 */
export function InventoryClient({
  items,
  nextCursor,
  counts,
  models,
  filters,
}: InventoryClientProps) {
  const router = useRouter();

  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(),
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [bulkAddOpen, setBulkAddOpen] = useState(false);

  const [editingItem, setEditingItem] =
    useState<PartItemListItem | null>(null);

  const [deletingItem, setDeletingItem] =
    useState<PartItemListItem | null>(null);

  const [searchInput, setSearchInput] = useState(
    filters.search ?? "",
  );

  const total =
    counts.ON_SHELF +
    counts.IN_REPAIR_BOX +
    counts.IN_REPAIR +
    counts.WRITTEN_OFF;

  const hasActiveFilters = Boolean(
    filters.status ||
    filters.category ||
    filters.condition ||
    filters.modelId ||
    filters.search,
  );

  const allSelected =
    items.length > 0 &&
    items.every((item) => selected.has(item.id));

  // Синхронизируем локальное поле поиска с URL.
  useEffect(() => {
    setSearchInput(filters.search ?? "");
  }, [filters.search]);

  // При смене страницы или фильтров очищаем выбранные позиции.
  useEffect(() => {
    setSelected(new Set());
  }, [items]);

  /**
   * Строит URL инвентаря из набора фильтров.
   * Пустые значения в query string не добавляются.
   */
  function buildUrl(nextFilters: InventoryFilters): string {
    const params = new URLSearchParams();

    if (nextFilters.status) {
      params.set("status", nextFilters.status);
    }

    if (nextFilters.category) {
      params.set("category", nextFilters.category);
    }

    if (nextFilters.condition) {
      params.set("condition", nextFilters.condition);
    }

    if (nextFilters.modelId) {
      params.set("modelId", nextFilters.modelId);
    }

    if (nextFilters.search) {
      params.set("search", nextFilters.search);
    }

    if (nextFilters.cursor) {
      params.set("cursor", nextFilters.cursor);
    }

    const query = params.toString();

    return query ? `/inventory?${query}` : "/inventory";
  }

  /**
   * Применяет фильтры и сбрасывает пагинацию при изменении условий поиска.
   * Явная передача cursor позволяет перейти на следующую страницу
   * или вернуться в начало без сброса остальных фильтров.
   */
  function applyFilters(partial: Partial<InventoryFilters>) {
    const hasExplicitCursor = Object.prototype.hasOwnProperty.call(
      partial,
      "cursor",
    );

    const next: InventoryFilters = {
      ...filters,
      ...partial,
      ...(!hasExplicitCursor ? { cursor: undefined } : {}),
    };

    router.push(buildUrl(next));
  }

  /**
   * Сбрасывает все фильтры и возвращает первую страницу инвентаря.
   */
  function resetFilters() {
    router.push("/inventory");
  }

  /**
   * Добавляет или убирает одну позицию из выбранных.
   */
  function toggleItem(id: string) {
    setSelected((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  /**
   * Выбирает все позиции текущей страницы или снимает выделение.
   */
  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
      return;
    }

    setSelected(new Set(items.map((item) => item.id)));
  }

  /**
   * Массово изменяет статус выбранных позиций.
   * Каждый переход проходит серверную проверку допустимости.
   */
  async function handleBulkStatus(toStatus: PartStatus) {
    const ids = Array.from(selected);

    if (ids.length === 0) {
      return;
    }

    let success = 0;
    let failed = 0;
    let firstError = "";

    for (const id of ids) {
      const result = await changeItemStatus({
        itemId: id,
        toStatus,
      });

      if (result.ok) {
        success += 1;
      } else {
        failed += 1;

        if (!firstError) {
          firstError = result.error;
        }
      }
    }

    if (success > 0) {
      toast.success(
        `Статус изменён: ${formatPlural(success, [
          "позиция",
          "позиции",
          "позиций",
        ])}`,
      );
    }

    if (failed > 0) {
      toast.error(
        `Не удалось изменить у ${formatPlural(failed, [
          "позиции",
          "позиций",
          "позиций",
        ])}: ${firstError}`,
      );
    }

    setSelected(new Set());
    router.refresh();
  }

  /**
   * Переходит к созданию акта с уже выбранными позициями.
   */
  function createTransferForSelected() {
    if (selected.size === 0) {
      return;
    }

    const itemIds = Array.from(selected)
      .map(encodeURIComponent)
      .join(",");

    router.push(`/transfers/new?itemIds=${itemIds}`);
  }

  return (
    <div className="space-y-4">
      {/* Статусные вкладки */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => {
          const isActive = filters.status === tab.value;

          const count = tab.value
            ? counts[tab.value]
            : total;

          return (
            <button
              key={tab.value ?? "ALL"}
              type="button"
              onClick={() => applyFilters({ status: tab.value })}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700",
              )}
            >
              {tab.label}{" "}
              <span className="ml-1 opacity-70 tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Панель поиска и действий */}
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <form
            onSubmit={(event) => {
              event.preventDefault();

              applyFilters({
                search: searchInput.trim() || undefined,
              });
            }}
            className="relative w-full flex-1 sm:max-w-md"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              placeholder="Поиск: серийник, локация, заметки, модель…"
              className="pl-9 pr-9"
              aria-label="Поиск комплектующих"
            />

            {searchInput && (
              <button
                type="button"
                aria-label="Очистить поиск"
                onClick={() => {
                  setSearchInput("");
                  applyFilters({ search: undefined });
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </form>

          <div className="ml-auto flex gap-2">
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex-1 gap-2 sm:flex-none"
            >
              <Plus className="size-4" />
              Добавить
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setBulkAddOpen(true)}
              className="flex-1 gap-2 sm:flex-none"
            >
              <Layers className="size-4" />
              Доб.несколько
            </Button>
          </div>
        </div>

        {/* Дополнительные фильтры */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filters.category ?? ""}
            onChange={(event) =>
              applyFilters({
                category:
                  (event.target.value as PartCategory) || undefined,
              })
            }
            className={SELECT_CLASS}
            aria-label="Фильтр по категории"
          >
            <option value="">Все категории</option>

            {CATEGORIES.map((category) => (
              <option
                key={category.value}
                value={category.value}
              >
                {category.label}
              </option>
            ))}
          </select>

          <select
            value={filters.condition ?? ""}
            onChange={(event) =>
              applyFilters({
                condition:
                  (event.target.value as PartCondition) || undefined,
              })
            }
            className={SELECT_CLASS}
            aria-label="Фильтр по состоянию"
          >
            <option value="">Любое состояние</option>

            {CONDITIONS.map((condition) => (
              <option
                key={condition.value}
                value={condition.value}
              >
                {condition.label}
              </option>
            ))}
          </select>

          <select
            value={filters.modelId ?? ""}
            onChange={(event) =>
              applyFilters({
                modelId: event.target.value || undefined,
              })
            }
            className={cn(SELECT_CLASS, "max-w-full sm:max-w-64")}
            aria-label="Фильтр по модели"
          >
            <option value="">Все модели</option>

            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="gap-1.5 text-muted-foreground"
            >
              <X className="size-3.5" />
              Сбросить
            </Button>
          )}
        </div>
      </div>

      {/* Информация о странице и массовом выборе */}
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <span>
            Показано{" "}
            <span className="font-medium text-foreground">
              {items.length}
            </span>
            {nextCursor ? " и более" : ""}
          </span>

          {filters.cursor && (
            <button
              type="button"
              onClick={() => applyFilters({ cursor: undefined })}
              className="cursor-pointer text-indigo-600 hover:underline dark:text-indigo-400"
            >
              ← В начало
            </button>
          )}
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={toggleAll}
            className="cursor-pointer text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {allSelected ? "Снять выбор" : "Выбрать все"}
          </button>
        )}

        {nextCursor && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => applyFilters({ cursor: nextCursor })}
          >
            Показать ещё
          </Button>
        )}
      </div>

      {/* Пустое состояние */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900">
          {hasActiveFilters ? (
            <>
              <SearchX className="size-10 text-muted-foreground/60" />

              <h2 className="mt-4 text-base font-semibold">
                Ничего не найдено
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Попробуйте изменить фильтры.
              </p>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={resetFilters}
              >
                Сбросить фильтры
              </Button>
            </>
          ) : (
            <>
              <Package className="size-10 text-muted-foreground/60" />

              <h2 className="mt-4 text-base font-semibold">
                Позиций пока нет
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Добавьте первую позицию или массово пополните склад.
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="gap-2"
                >
                  <Plus className="size-4" />
                  Добавить
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setBulkAddOpen(true)}
                  className="gap-2"
                >
                  <Layers className="size-4" />
                  Массово
                </Button>
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Desktop: таблица позиций */}
          <div className="hidden md:block">
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-muted-foreground dark:bg-zinc-950/50">
                    <tr>
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          className={CHECKBOX_CLASS}
                          checked={allSelected}
                          onChange={toggleAll}
                          aria-label="Выбрать все позиции на странице"
                        />
                      </th>

                      <th className="px-3 py-3 font-medium">
                        Модель
                      </th>

                      <th className="px-3 py-3 font-medium">
                        Состояние
                      </th>

                      <th className="px-3 py-3 font-medium">
                        Статус
                      </th>

                      <th className="px-3 py-3 font-medium">
                        Серийный номер
                      </th>

                      <th className="px-3 py-3 font-medium">
                        Локация
                      </th>

                      <th className="px-3 py-3 font-medium">
                        Заметки
                      </th>

                      <th className="w-20 px-3 py-3" />
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {items.map((item) => (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            className={CHECKBOX_CLASS}
                            checked={selected.has(item.id)}
                            onChange={() => toggleItem(item.id)}
                            aria-label={`Выбрать ${item.model.name}`}
                          />
                        </td>

                        <td className="max-w-52 px-3 py-3">
                          <p className="truncate font-medium">
                            {item.model.name}
                          </p>

                          <div className="mt-1">
                            <CategoryBadge
                              category={item.model.category}
                            />
                          </div>
                        </td>

                        {/* Условие скрывает только бейдж, ячейка всегда отображается */}
                        <td className="px-3 py-3">
                          {shouldHideConditionBadge(item.status) ? (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          ) : (
                            <ConditionBadge condition={item.condition} />
                          )}
                        </td>

                        <td className="px-3 py-3">
                          <StatusBadge status={item.status} />
                        </td>

                        <td className="px-3 py-3">
                          {item.serialNumber ? (
                            <span className="font-mono text-xs">
                              {item.serialNumber}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">
                              —
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          <span
                            className={cn(
                              !item.location && "text-muted-foreground",
                            )}
                          >
                            {item.location ?? "—"}
                          </span>
                        </td>

                        <td
                          className="max-w-40 px-3 py-3 text-muted-foreground"
                          title={item.notes ?? undefined}
                        >
                          {item.notes
                            ? truncate(item.notes, 40)
                            : "—"}
                        </td>

                        <td className="px-3 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              title="Редактировать"
                              aria-label="Редактировать позицию"
                              onClick={() => setEditingItem(item)}
                            >
                              <Pencil className="size-4" />
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 text-red-600 hover:text-red-700 dark:text-red-400"
                              title="Удалить"
                              aria-label="Удалить позицию"
                              onClick={() => setDeletingItem(item)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Mobile: карточки позиций */}
          <div className="md:hidden space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <input
                  type="checkbox"
                  className={`${CHECKBOX_CLASS} mt-1 shrink-0`}
                  checked={selected.has(item.id)}
                  onChange={() => toggleItem(item.id)}
                  aria-label={`Выбрать ${item.model.name}`}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 wrap-break-word text-sm font-semibold">
                      {item.model.name}
                    </p>

                    <StatusBadge status={item.status} />
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <CategoryBadge category={item.model.category} />

                    {/* Условие скрывает только бейдж, карточка остаётся целой */}
                    {shouldHideConditionBadge(item.status) ? (
                      <span className="text-xs text-muted-foreground">
                        —
                      </span>
                    ) : (
                      <ConditionBadge condition={item.condition} />
                    )}
                  </div>

                  {item.serialNumber && (
                    <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
                      Серийный: {item.serialNumber}
                    </p>
                  )}

                  {item.location && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0" />
                      <span className="wrap-break-word">
                        {item.location}
                      </span>
                    </p>
                  )}

                  {item.notes && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {item.notes}
                    </p>
                  )}

                  <div className="mt-3 flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingItem(item)}
                    >
                      <Pencil className="mr-1.5 size-3.5" />
                      Редактировать
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-red-600 hover:text-red-700 dark:text-red-400"
                      aria-label="Удалить позицию"
                      onClick={() => setDeletingItem(item)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Панель массовых действий */}
      {selected.size > 0 && (
        <div className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          <span className="mr-auto text-sm font-medium">
            Выбрано:{" "}
            <span className="tabular-nums">{selected.size}</span>
          </span>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => void handleBulkStatus("IN_REPAIR_BOX")}
          >
            <Archive className="size-3.5" />
            <span className="hidden sm:inline">В коробку</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => void handleBulkStatus("ON_SHELF")}
          >
            <PackageCheck className="size-3.5" />
            <span className="hidden sm:inline">На стеллаж</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5 text-red-600 hover:text-red-700 dark:text-red-400"
            onClick={() => void handleBulkStatus("WRITTEN_OFF")}
          >
            <Trash2 className="size-3.5" />
            <span className="hidden sm:inline">Списать</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={createTransferForSelected}
          >
            <ArrowLeftRight className="size-3.5" />
            <span className="hidden sm:inline">Оформить акт</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Снять выбор"
            onClick={() => setSelected(new Set())}
          >
            <X className="size-4" />
          </Button>
        </div>
      )}

      {/* Диалог создания позиции */}
      <ItemFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        models={models}
        onSuccess={() => router.refresh()}
      />

      {/* Диалог редактирования позиции */}
      <ItemFormDialog
        open={!!editingItem}
        onOpenChange={(open: boolean) => {
          if (!open) {
            setEditingItem(null);
          }
        }}
        item={editingItem ?? undefined}
        models={models}
        onSuccess={() => {
          setEditingItem(null);
          router.refresh();
        }}
      />

      {/* Диалог массового добавления */}
      <BulkAddDialog
        open={bulkAddOpen}
        onOpenChange={setBulkAddOpen}
        models={models}
        onSuccess={() => router.refresh()}
      />

      {/* Диалог удаления */}
      <ItemDeleteDialog
        open={!!deletingItem}
        onOpenChange={(open: boolean) => {
          if (!open) {
            setDeletingItem(null);
          }
        }}
        item={deletingItem}
        onSuccess={() => {
          setDeletingItem(null);
          router.refresh();
        }}
      />
    </div>
  );
}
