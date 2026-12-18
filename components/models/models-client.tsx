"use client";

// components/models/models-client.tsx

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Boxes,
} from "lucide-react";

import type { PartCategory } from "@/app/generated/prisma/enums";
import type { PartModelListItem } from "@/lib/queries/types";

import { cn, formatPlural, truncate } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { CategoryBadge } from "@/components/shared/category-badge";

import { ModelFormDialog } from "@/components/models/model-form-dialog";
import { ModelDeleteDialog } from "@/components/models/model-delete-dialog";

type ModelsClientProps = {
  models: PartModelListItem[];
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

const COUNT_COLUMNS = [
  {
    key: "onShelf",
    label: "Стеллаж",
    status: "ON_SHELF",
  },
  {
    key: "inBox",
    label: "Коробка",
    status: "IN_REPAIR_BOX",
  },
  {
    key: "inRepair",
    label: "Ремонт",
    status: "IN_REPAIR",
  },
  {
    key: "writtenOff",
    label: "Списано",
    status: "WRITTEN_OFF",
  },
] as const;

const SELECT_CLASS =
  "h-9 w-full sm:w-48 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

/**
 * Клиентский интерфейс справочника моделей.
 * Содержит поиск, фильтрацию, таблицу и диалоги CRUD.
 */
export function ModelsClient({ models }: ModelsClientProps) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState<PartCategory | "ALL">("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [editingModel, setEditingModel] =
    useState<PartModelListItem | null>(null);
  const [deletingModel, setDeletingModel] =
    useState<PartModelListItem | null>(null);

  const filteredModels = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();

    return models.filter((model) => {
      if (
        categoryFilter !== "ALL" &&
        model.category !== categoryFilter
      ) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return [
        model.name,
        model.vendor,
        model.compatibleWith,
      ].some((value) =>
        value?.toLocaleLowerCase().includes(normalizedSearch),
      );
    });
  }, [models, search, categoryFilter]);

  const hasActiveFilters =
    search.trim().length > 0 || categoryFilter !== "ALL";

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("ALL");
  };

  const handleSuccess = () => {
    router.refresh();
  };

  return (
    <>
      <div className="space-y-4">
        {/* Панель поиска и фильтров */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              placeholder="Поиск по названию, вендору, совместимости…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-9"
              aria-label="Поиск моделей"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(
                event.target.value as PartCategory | "ALL",
              )
            }
            className={SELECT_CLASS}
            aria-label="Фильтр по категории"
          >
            <option value="ALL">Все категории</option>

            {CATEGORIES.map((category) => (
              <option
                key={category.value}
                value={category.value}
              >
                {category.label}
              </option>
            ))}
          </select>

          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="w-full gap-2 sm:ml-auto sm:w-auto"
          >
            <Plus className="size-4" />
            Добавить модель
          </Button>
        </div>

        {/* Счётчик результатов */}
        <div className="text-xs text-muted-foreground">
          {hasActiveFilters ? (
            <>
              Показано{" "}
              <span className="font-medium text-foreground">
                {filteredModels.length}
              </span>{" "}
              из {models.length}{" "}
              {formatPlural(models.length, [
                "модели",
                "моделей",
                "моделей",
              ])}
            </>
          ) : (
            <>
              {formatPlural(models.length, [
                "модель",
                "модели",
                "моделей",
              ])}
            </>
          )}
        </div>

        {/* Состояние пустого справочника */}
        {models.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-zinc-100 dark:bg-zinc-800">
              <Boxes className="size-7 text-muted-foreground" />
            </div>

            <h2 className="mt-4 text-base font-semibold">
              Моделей пока нет
            </h2>

            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Добавьте первую модель картриджа, фотобарабана
              или другой комплектующей.
            </p>

            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-5 gap-2"
            >
              <Plus className="size-4" />
              Добавить модель
            </Button>
          </div>
        ) : filteredModels.length === 0 ? (
          /* Состояние отсутствия результатов поиска */
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <Search className="size-9 text-muted-foreground/60" />

            <h2 className="mt-4 text-base font-semibold">
              Ничего не найдено
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Попробуйте изменить поисковый запрос или категорию.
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
          </div>
        ) : (
          <>
            {/* Десктопная таблица */}
            <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-muted-foreground dark:bg-zinc-950/50">
                    <tr>
                      <th className="px-4 py-3 font-medium">
                        Модель
                      </th>

                      <th className="px-4 py-3 font-medium">
                        Категория
                      </th>

                      <th className="px-4 py-3 font-medium">
                        Вендор
                      </th>

                      <th className="px-3 py-3 text-center font-medium">
                        На стеллаже
                      </th>

                      <th className="px-3 py-3 text-center font-medium">
                        В коробке
                      </th>

                      <th className="px-3 py-3 text-center font-medium">
                        В ремонте
                      </th>

                      <th className="px-3 py-3 text-center font-medium">
                        Списано
                      </th>

                      <th className="w-24 px-3 py-3" />
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {filteredModels.map((model) => (
                      <tr
                        key={model.id}
                        className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
                      >
                        <td className="max-w-xs px-4 py-3">
                          <p className="truncate font-medium">
                            {model.name}
                          </p>

                          {model.compatibleWith && (
                            <p
                              className="mt-0.5 truncate text-xs text-muted-foreground"
                              title={model.compatibleWith}
                            >
                              {truncate(
                                model.compatibleWith,
                                80,
                              )}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <CategoryBadge category={model.category} />
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              !model.vendor &&
                              "text-muted-foreground",
                            )}
                          >
                            {model.vendor ?? "—"}
                          </span>
                        </td>

                        {COUNT_COLUMNS.map((column) => {
                          const value =
                            model.counts[column.key];

                          return (
                            <td
                              key={column.key}
                              className="px-3 py-3 text-center tabular-nums"
                            >
                              {value > 0 ? (
                                <Link
                                  href={`/inventory?modelId=${encodeURIComponent(model.id)}&status=${column.status}`}
                                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                                  title={`Посмотреть позиции: ${column.label.toLowerCase()}`}
                                >
                                  {value}
                                </Link>
                              ) : (
                                <span className="text-muted-foreground">
                                  0
                                </span>
                              )}
                            </td>
                          );
                        })}

                        {/* Действия */}
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              title="Редактировать"
                              aria-label={`Редактировать ${model.name}`}
                              onClick={() =>
                                setEditingModel(model)
                              }
                            >
                              <Pencil className="size-4" />
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 text-red-600 hover:text-red-700 dark:text-red-400"
                              title="Удалить"
                              aria-label={`Удалить ${model.name}`}
                              onClick={() =>
                                setDeletingModel(model)
                              }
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

            {/* Мобильные карточки */}
            <div className="grid gap-3 md:hidden">
              {filteredModels.map((model) => (
                <div
                  key={model.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-semibold">
                        {model.name}
                      </h3>

                      <div className="mt-2">
                        <CategoryBadge category={model.category} />
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label="Редактировать модель"
                        onClick={() => setEditingModel(model)}
                      >
                        <Pencil className="size-4" />
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-red-600 hover:text-red-700 dark:text-red-400"
                        aria-label="Удалить модель"
                        onClick={() => setDeletingModel(model)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                    <p>
                      Вендор: {model.vendor ?? "—"}
                    </p>

                    {model.compatibleWith && (
                      <p className="break-words">
                        Совместимость: {model.compatibleWith}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-4 gap-2">
                    {COUNT_COLUMNS.map((column) => {
                      const value =
                        model.counts[column.key];

                      return (
                        <Link
                          key={column.key}
                          href={`/inventory?modelId=${encodeURIComponent(model.id)}&status=${column.status}`}
                          className={cn(
                            "flex min-w-0 flex-col items-center rounded-lg bg-zinc-50 px-1.5 py-2 dark:bg-zinc-800/60",
                            value > 0 &&
                            "hover:bg-indigo-50 dark:hover:bg-indigo-950/40",
                          )}
                        >
                          <span
                            className={cn(
                              "text-base font-semibold tabular-nums",
                              value === 0
                                ? "text-muted-foreground"
                                : "text-indigo-600 dark:text-indigo-400",
                            )}
                          >
                            {value}
                          </span>

                          <span className="mt-0.5 text-[10px] text-muted-foreground">
                            {column.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Диалог создания */}
      <ModelFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={handleSuccess}
      />

      {/* Диалог редактирования */}
      <ModelFormDialog
        open={!!editingModel}
        onOpenChange={(open: any) => {
          if (!open) {
            setEditingModel(null);
          }
        }}
        model={editingModel ?? undefined}
        onSuccess={() => {
          setEditingModel(null);
          handleSuccess();
        }}
      />

      {/* Диалог удаления */}
      <ModelDeleteDialog
        open={!!deletingModel}
        onOpenChange={(open: any) => {
          if (!open) {
            setDeletingModel(null);
          }
        }}
        model={deletingModel}
        onSuccess={() => {
          setDeletingModel(null);
          handleSuccess();
        }}
      />
    </>
  );
}