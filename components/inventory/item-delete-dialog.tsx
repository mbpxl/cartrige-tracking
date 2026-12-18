"use client";

// components/inventory/item-delete-dialog.tsx

import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { toast } from "sonner";

import type { PartStatus } from "@/app/generated/prisma/enums";
import type { PartItemListItem } from "@/lib/queries/types";

import { deletePartItem } from "@/app/actions/items";

import { Button } from "@/components/ui/button";

type ItemDeleteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: PartItemListItem | null;
  onSuccess?: () => void;
};

/**
 * Диалог подтверждения удаления единицы инвентаря.
 *
 * Используется собственная Tailwind-модалка вместо AlertDialog,
 * чтобы сохранить совместимость с установленным Base UI.
 */
export function ItemDeleteDialog({
  open,
  onOpenChange,
  item,
  onSuccess,
}: ItemDeleteDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Сбрасываем старую ошибку при открытии другого диалога.
  useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open, item]);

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

  /**
   * Удаляет выбранную единицу, если она не участвует в складских актах.
   */
  async function handleDelete() {
    if (!item || isSubmitting) {
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const result = await deletePartItem(item.id);

      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Позиция удалена");

      onSuccess?.();
      onOpenChange(false);
    } catch (deleteError: unknown) {
      console.error("[ItemDeleteDialog]", deleteError);

      const message =
        "Не удалось удалить позицию. Попробуйте ещё раз.";

      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!open || !item) {
    return null;
  }

  const isWrittenOff =
    item.status === ("WRITTEN_OFF" satisfies PartStatus);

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
        aria-labelledby="delete-item-title"
        aria-describedby="delete-item-description"
        className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between gap-4">
          <h2
            id="delete-item-title"
            className="text-lg font-semibold tracking-tight"
          >
            Удалить позицию?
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
          id="delete-item-description"
          className="mt-3 text-sm leading-relaxed text-muted-foreground"
        >
          Удалить позицию{" "}
          <span className="font-semibold text-foreground">
            «{item.model.name}»
          </span>
          {item.serialNumber && (
            <>
              {" "}
              ({item.serialNumber})
            </>
          )}
          ? Это действие нельзя отменить.
        </p>

        {/* Предупреждение о сохранении истории */}
        {!isWrittenOff && (
          <div className="mt-4 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 dark:border-amber-900 dark:bg-amber-950/40">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />

            <p className="text-sm leading-relaxed text-amber-900 dark:text-amber-200">
              Позиция не списана. Возможно, вместо удаления
              стоит перевести её в статус «Списана» — тогда
              история сохранится.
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