
"use client";

// components/inventory/bulk-add-dialog.tsx

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { toast } from "sonner";

import type {
  PartCondition,
  PartStatus,
} from "@/app/generated/prisma/enums";
import type { PartModelSummary } from "@/lib/queries/types";

import { createManyPartItems } from "@/app/actions/items";

import type { CreateManyPartItemsInput } from "@/lib/validators/partItem";

import { formatPlural } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type BulkAddDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  models: PartModelSummary[];
  onSuccess?: () => void;
};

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
 * Диалог массового добавления комплектующих одной модели.
 *
 * Использует самописную Tailwind-модалку, как формы справочника моделей.
 */
export function BulkAddDialog({
  open,
  onOpenChange,
  models,
  onSuccess,
}: BulkAddDialogProps) {
  const [modelId, setModelId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [condition, setCondition] =
    useState<PartCondition>("REFILLED");
  const [initialStatus, setInitialStatus] =
    useState<PartStatus>("ON_SHELF");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // При открытии сбрасываем форму к начальным значениям.
  useEffect(() => {
    if (!open) {
      return;
    }

    setModelId(models[0]?.id ?? "");
    setQuantity("1");
    setCondition("REFILLED");
    setInitialStatus("ON_SHELF");
    setLocation("");
    setNotes("");
    setError(null);
  }, [open, models]);

  // Закрытие по Escape.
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

  /**
   * Создаёт указанное количество комплектующих одной модели.
   */
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const numericQuantity = Number(quantity);

    if (
      !Number.isInteger(numericQuantity) ||
      numericQuantity < 1 ||
      numericQuantity > 100
    ) {
      setError("Количество должно быть от 1 до 100");
      return;
    }

    if (!modelId) {
      setError("Выберите модель комплектующего");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const finalCondition = requiresUsedCondition(initialStatus)
        ? "USED"
        : condition;

      const payload: CreateManyPartItemsInput = {
        modelId,
        quantity: numericQuantity,
        condition: finalCondition,
        initialStatus,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
      };

      const result = await createManyPartItems(payload);

      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success(
        `Добавлено ${formatPlural(result.data.count, [
          "позиция",
          "позиции",
          "позиций",
        ])}`,
      );

      // Сбрасываем поля после успешного добавления.
      setModelId(models[0]?.id ?? "");
      setQuantity("1");
      setCondition("REFILLED");
      setInitialStatus("ON_SHELF");
      setLocation("");
      setNotes("");

      onSuccess?.();
      onOpenChange(false);
    } catch (submitError: unknown) {
      console.error("[BulkAddDialog]", submitError);

      const message =
        "Не удалось добавить позиции. Попробуйте ещё раз.";

      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!open) {
    return null;
  }

  const hasNoModels = models.length === 0;
  const conditionIsLocked = requiresUsedCondition(initialStatus);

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
        aria-labelledby="bulk-add-title"
        className="my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between gap-4">
          <h2
            id="bulk-add-title"
            className="text-lg font-semibold tracking-tight"
          >
            Массовое добавление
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
          Добавьте несколько единиц одной модели на склад.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-4"
        >
          {/* Модель */}
          <div>
            <label
              htmlFor="bulk-model"
              className="mb-1.5 block text-sm font-medium"
            >
              Модель <span className="text-red-500">*</span>
            </label>

            <select
              id="bulk-model"
              value={modelId}
              onChange={(event) => {
                setModelId(event.target.value);
                setError(null);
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
          </div>

          {/* Предупреждение об отсутствии моделей */}
          {hasNoModels && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <p>Сначала добавьте модель в справочнике.</p>

              <Link
                href="/models"
                className="mt-2 inline-block font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Перейти в модели →
              </Link>
            </div>
          )}

          {/* Количество */}
          <div>
            <label
              htmlFor="bulk-quantity"
              className="mb-1.5 block text-sm font-medium"
            >
              Количество <span className="text-red-500">*</span>
            </label>

            <Input
              id="bulk-quantity"
              type="number"
              min={1}
              max={100}
              step={1}
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                setError(null);
              }}
              disabled={isSubmitting}
              required
            />

            <p className="mt-1 text-xs text-muted-foreground">
              От 1 до 100
            </p>
          </div>

          {/* Начальный статус */}
          <div>
            <label
              htmlFor="bulk-initial-status"
              className="mb-1.5 block text-sm font-medium"
            >
              Начальный статус
            </label>

            <select
              id="bulk-initial-status"
              value={initialStatus}
              onChange={(event) => {
                const nextStatus = event.target.value as PartStatus;

                setInitialStatus(nextStatus);

                if (requiresUsedCondition(nextStatus)) {
                  setCondition("USED");
                }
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
                  htmlFor="bulk-condition"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Состояние
                </label>

                <select
                  id="bulk-condition"
                  value={condition}
                  onChange={(event) =>
                    setCondition(event.target.value as PartCondition)
                  }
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
          </div>

          {/* Локация */}
          <div>
            <label
              htmlFor="bulk-location"
              className="mb-1.5 block text-sm font-medium"
            >
              Локация
            </label>

            <Input
              id="bulk-location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Стеллаж A, полка 2"
              maxLength={120}
              disabled={isSubmitting}
            />
          </div>

          {/* Заметки */}
          <div>
            <label
              htmlFor="bulk-notes"
              className="mb-1.5 block text-sm font-medium"
            >
              Заметки
            </label>

            <textarea
              id="bulk-notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Дополнительная информация..."
              maxLength={1000}
              disabled={isSubmitting}
              className={TEXTAREA_CLASS}
            />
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
              {isSubmitting ? "Сохранение…" : "Добавить"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
