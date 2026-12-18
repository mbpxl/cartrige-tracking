"use client";

// components/models/model-delete-dialog.tsx

import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { toast } from "sonner";

import type { PartModelListItem } from "@/lib/queries/types";

import { deletePartModel } from "@/app/actions/models";

import { formatPlural } from "@/lib/utils";

import { Button } from "@/components/ui/button";

type ModelDeleteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  model: PartModelListItem | null;
  onSuccess?: () => void;
};

/**
 * Диалог подтверждения удаления модели комплектующего.
 *
 * Используется собственная модалка на Tailwind вместо AlertDialog,
 * чтобы не зависеть от различий API Base UI и Radix UI.
 */
export function ModelDeleteDialog({
  open,
  onOpenChange,
  model,
  onSuccess,
}: ModelDeleteDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Сбрасываем старую ошибку при открытии нового диалога.
  useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open, model]);

  // Закрываем диалог при нажатии Escape.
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
   * Выполняет удаление выбранной модели.
   */
  const handleDelete = async () => {
    if (!model || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await deletePartModel(model.id);

      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Модель удалена");

      onSuccess?.();
      onOpenChange(false);
    } catch (deleteError: unknown) {
      console.error("[ModelDeleteDialog]", deleteError);

      const message =
        "Не удалось удалить модель. Попробуйте ещё раз.";

      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open || !model) {
    return null;
  }

  const totalItems =
    model.counts.onShelf +
    model.counts.inBox +
    model.counts.inRepair +
    model.counts.writtenOff;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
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
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-model-title"
        aria-describedby="delete-model-description"
        className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between gap-4">
          <h2
            id="delete-model-title"
            className="text-lg font-semibold tracking-tight"
          >
            Удалить модель?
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

        {/* Описание */}
        <p
          id="delete-model-description"
          className="mt-3 text-sm leading-relaxed text-muted-foreground"
        >
          Вы действительно хотите удалить модель{" "}
          <span className="font-semibold text-foreground">
            «{model.name}»
          </span>
          ? Это действие нельзя отменить.
        </p>

        {/* Предупреждение о связанных позициях */}
        {totalItems > 0 && (
          <div className="mt-4 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 dark:border-amber-900 dark:bg-amber-950/40">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />

            <p className="text-sm leading-relaxed text-amber-900 dark:text-amber-200">
              У этой модели есть{" "}
              <span className="font-semibold">
                {formatPlural(totalItems, [
                  "позиция",
                  "позиции",
                  "позиций",
                ])}
              </span>
              . Удалить её не получится. Вместо этого можно
              списать позиции в инвентаре.
            </p>
          </div>
        )}

        {/* Ошибка сервера */}
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
          >
            {error}
          </div>
        )}

        {/* Кнопки */}
        <div className="mt-6 flex justify-end gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Отмена
          </Button>

          <Button
            type="button"
            variant="destructive"
            disabled={isSubmitting}
            onClick={() => void handleDelete()}
          >
            {isSubmitting ? "Удаление…" : "Удалить"}
          </Button>
        </div>
      </div>
    </div>
  );
}