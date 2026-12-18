
"use client";

// components/inventory/item-form-dialog.tsx

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { toast } from "sonner";

import type {
  PartCondition,
  PartStatus,
} from "@/app/generated/prisma/enums";

import type {
  PartItemListItem,
  PartModelSummary,
} from "@/lib/queries/types";

import {
  createPartItem,
  updatePartItem,
} from "@/app/actions/items";

import type {
  CreatePartItemInput,
  UpdatePartItemInput,
} from "@/lib/validators/partItem";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ItemFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: PartItemListItem;
  models: PartModelSummary[];
  onSuccess?: () => void;
};

type FieldErrors = Record<string, string[]>;

const CONDITIONS: Array<{
  value: PartCondition;
  label: string;
}> = [
    { value: "NEW", label: "Новая" },
    { value: "REFILLED", label: "Заправленная" },
    { value: "USED", label: "Б/у" },
  ];

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

const TEXTAREA_CLASS =
  "w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

const FIELD_ERROR_CLASS =
  "mt-1 text-xs text-red-600 dark:text-red-400";

/**
 * Проверяет, требуется ли для статуса состояние USED.
 */
function requiresUsedCondition(status: PartStatus): boolean {
  return (
    status === "IN_REPAIR_BOX" ||
    status === "IN_REPAIR"
  );
}

/**
 * Диалог создания и редактирования единицы инвентаря.
 *
 * Используется собственная модалка на Tailwind, как в диалогах
 * справочника моделей. Нативные select не зависят от API Base UI.
 */
export function ItemFormDialog({
  open,
  onOpenChange,
  item,
  models,
  onSuccess,
}: ItemFormDialogProps) {
  const [modelId, setModelId] = useState("");
  const [condition, setCondition] =
    useState<PartCondition>("REFILLED");
  const [initialStatus, setInitialStatus] =
    useState<PartStatus>("ON_SHELF");
  const [serialNumber, setSerialNumber] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] =
    useState<FieldErrors | null>(null);

  // При открытии заполняем форму данными выбранной позиции
  // или устанавливаем значения по умолчанию для новой.
  useEffect(() => {
    if (!open) {
      return;
    }

    setModelId(item?.modelId ?? models[0]?.id ?? "");
    setCondition(item?.condition ?? "REFILLED");
    setInitialStatus("ON_SHELF");
    setSerialNumber(item?.serialNumber ?? "");
    setLocation(item?.location ?? "");
    setNotes(item?.notes ?? "");

    setError(null);
    setFieldErrors(null);
  }, [open, item, models]);

  // Закрытие диалога по Escape.
  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onOpenChange(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isSubmitting, onOpenChange]);

  const clearErrors = () => {
    setError(null);
    setFieldErrors(null);
  };

  /**
   * Создаёт новую позицию или обновляет характеристики существующей.
   */
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setError(null);
    setFieldErrors(null);
    setIsSubmitting(true);

    try {
      const normalizedFields = {
        serialNumber: serialNumber.trim() || undefined,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      if (item) {
        const conditionIsLocked = requiresUsedCondition(item.status);

        const payload: UpdatePartItemInput = {
          ...normalizedFields,
          ...(conditionIsLocked ? {} : { condition }),
        };

        const result = await updatePartItem(item.id, payload);

        if (!result.ok) {
          setError(result.error);
          setFieldErrors(result.fieldErrors ?? null);
          toast.error(result.error);
          return;
        }

        toast.success("Позиция обновлена");
      } else {
        if (!modelId) {
          setError("Выберите модель комплектующего");
          return;
        }

        const finalCondition = requiresUsedCondition(initialStatus)
          ? "USED"
          : condition;

        const payload: CreatePartItemInput = {
          modelId,
          ...normalizedFields,
          condition: finalCondition,
          initialStatus,
        };

        const result = await createPartItem(payload);

        if (!result.ok) {
          setError(result.error);
          setFieldErrors(result.fieldErrors ?? null);
          toast.error(result.error);
          return;
        }

        toast.success("Позиция создана");
      }

      onSuccess?.();
      onOpenChange(false);
    } catch (submitError: unknown) {
      console.error("[ItemFormDialog]", submitError);

      const message =
        "Не удалось сохранить позицию. Попробуйте ещё раз.";

      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!open) {
    return null;
  }

  const isEditing = Boolean(item);
  const hasNoModels = !isEditing && models.length === 0;

  const conditionIsLocked = item
    ? requiresUsedCondition(item.status)
    : requiresUsedCondition(initialStatus);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSubmitting
        ) {
          onOpenChange(false);
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-dialog-title"
        className="my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between gap-4">
          <h2
            id="item-dialog-title"
            className="text-lg font-semibold tracking-tight"
          >
            {isEditing ? "Редактировать позицию" : "Новая позиция"}
          </h2>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            disabled={isSubmitting}
            aria-label="Закрыть"
            onClick={() => onOpenChange(false)}
          >
            <X className="size-4" />
          </Button>
        </div>

        <p className="mt-1 text-sm text-muted-foreground">
          {isEditing
            ? "Измените характеристики комплектующего."
            : "Добавьте единицу комплектующего на склад."}
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-4"
        >
          {/* Модель */}
          <div>
            <label
              htmlFor="item-model"
              className="mb-1.5 block text-sm font-medium"
            >
              Модель {!isEditing && (
                <span className="text-red-500">*</span>
              )}
            </label>

            {isEditing ? (
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-800/50">
                <p className="font-medium">{item?.model.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Модель нельзя изменить после создания позиции.
                </p>
              </div>
            ) : (
              <select
                id="item-model"
                value={modelId}
                onChange={(event) => {
                  setModelId(event.target.value);
                  clearErrors();
                }}
                disabled={isSubmitting || hasNoModels}
                required
                className={SELECT_CLASS}
              >
                <option value="">Выберите модель</option>

                {models.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            )}

            {!isEditing && fieldErrors?.modelId?.[0] && (
              <p className={FIELD_ERROR_CLASS}>
                {fieldErrors.modelId[0]}
              </p>
            )}
          </div>

          {/* Предупреждение при отсутствии моделей */}
          {hasNoModels && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <p>
                Сначала добавьте модель в справочнике.
              </p>

              <Link
                href="/models"
                className="mt-2 inline-block font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Перейти в модели →
              </Link>
            </div>
          )}

          {/* Начальный статус — только при создании */}
          {!item && (
            <div>
              <label
                htmlFor="initialStatus"
                className="mb-1.5 block text-sm font-medium"
              >
                Начальный статус
              </label>

              <select
                id="initialStatus"
                value={initialStatus}
                onChange={(event) => {
                  const nextStatus = event.target.value as PartStatus;

                  setInitialStatus(nextStatus);

                  if (requiresUsedCondition(nextStatus)) {
                    setCondition("USED");
                  }

                  clearErrors();
                }}
                disabled={isSubmitting}
                className={SELECT_CLASS}
              >
                <option value="ON_SHELF">На стеллаже</option>
                <option value="IN_REPAIR_BOX">В коробке</option>
                <option value="IN_REPAIR">В ремонте</option>
                <option value="WRITTEN_OFF">Списана</option>
              </select>
            </div>
          )}

          {/* Состояние */}
          <div>
            {conditionIsLocked ? (
              <>
                <p className="mb-1.5 text-sm font-medium">
                  Состояние
                </p>

                <p className="text-sm text-muted-foreground">
                  Б/у (автоматически для этого статуса)
                </p>
              </>
            ) : (
              <>
                <label
                  htmlFor="item-condition"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Состояние
                </label>

                <select
                  id="item-condition"
                  value={condition}
                  onChange={(event) => {
                    setCondition(event.target.value as PartCondition);
                    clearErrors();
                  }}
                  disabled={isSubmitting}
                  className={SELECT_CLASS}
                >
                  {CONDITIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </>
            )}

            {!conditionIsLocked && fieldErrors?.condition?.[0] && (
              <p className={FIELD_ERROR_CLASS}>
                {fieldErrors.condition[0]}
              </p>
            )}
          </div>

          {/* Подсказка при автоматическом состоянии */}
          {!item && conditionIsLocked && (
            <p className="text-xs text-muted-foreground">
              Для позиций в коробке и в ремонте состояние
              автоматически — Б/у.
            </p>
          )}

          {/* Серийный номер */}
          <div>
            <label
              htmlFor="item-serial"
              className="mb-1.5 block text-sm font-medium"
            >
              Серийный номер
            </label>

            <Input
              id="item-serial"
              value={serialNumber}
              onChange={(event) => {
                setSerialNumber(event.target.value);
                clearErrors();
              }}
              placeholder="SN-2024-001"
              maxLength={120}
              disabled={isSubmitting}
            />

            {fieldErrors?.serialNumber?.[0] && (
              <p className={FIELD_ERROR_CLASS}>
                {fieldErrors.serialNumber[0]}
              </p>
            )}
          </div>

          {/* Локация */}
          <div>
            <label
              htmlFor="item-location"
              className="mb-1.5 block text-sm font-medium"
            >
              Локация
            </label>

            <Input
              id="item-location"
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                clearErrors();
              }}
              placeholder="Стеллаж A, полка 2"
              maxLength={120}
              disabled={isSubmitting}
            />

            {fieldErrors?.location?.[0] && (
              <p className={FIELD_ERROR_CLASS}>
                {fieldErrors.location[0]}
              </p>
            )}
          </div>

          {/* Заметки */}
          <div>
            <label
              htmlFor="item-notes"
              className="mb-1.5 block text-sm font-medium"
            >
              Заметки
            </label>

            <textarea
              id="item-notes"
              rows={3}
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                clearErrors();
              }}
              placeholder="Дополнительная информация..."
              maxLength={1000}
              disabled={isSubmitting}
              className={TEXTAREA_CLASS}
            />

            {fieldErrors?.notes?.[0] && (
              <p className={FIELD_ERROR_CLASS}>
                {fieldErrors.notes[0]}
              </p>
            )}
          </div>

          {/* Общая ошибка */}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
            >
              {error}
            </div>
          )}

          {/* Кнопки */}
          <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Отмена
            </Button>

            <Button
              type="submit"
              disabled={isSubmitting || hasNoModels}
            >
              {isSubmitting
                ? "Сохранение…"
                : isEditing
                  ? "Сохранить"
                  : "Создать"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
