"use client";

// components/models/model-form-dialog.tsx

import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import type { ZodError } from "zod";

import type { PartCategory } from "@/app/generated/prisma/enums";
import type { PartModelListItem } from "@/lib/queries/types";

import {
  createPartModel,
  updatePartModel,
} from "@/app/actions/models";

import {
  createPartModelSchema,
  updatePartModelSchema,
  type CreatePartModelInput,
} from "@/lib/validators/partModel";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ModelFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  model?: PartModelListItem;
  onSuccess?: () => void;
};

type FieldErrors = Record<string, string[]>;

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

const SELECT_CLASS =
  "h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-950";

/**
 * Преобразует ошибки Zod в объект ошибок отдельных полей формы.
 */
function getFieldErrors(error: ZodError): FieldErrors {
  const result: FieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field !== "string") {
      continue;
    }

    result[field] ??= [];
    result[field].push(issue.message);
  }

  return result;
}

/**
 * Диалог создания и редактирования модели комплектующего.
 *
 * Используется собственная модалка на Tailwind вместо Dialog:
 * это исключает зависимость от различий API Base UI и Radix UI.
 * Закрытие поддерживается по Escape и клику на оверлей.
 */
export function ModelFormDialog({
  open,
  onOpenChange,
  model,
  onSuccess,
}: ModelFormDialogProps) {
  const [name, setName] = useState("");
  const [category, setCategory] =
    useState<PartCategory>("CARTRIDGE");
  const [vendor, setVendor] = useState("");
  const [compatibleWith, setCompatibleWith] = useState("");
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] =
    useState<FieldErrors | null>(null);

  // При открытии сбрасываем форму или заполняем её данными модели.
  useEffect(() => {
    if (!open) {
      return;
    }

    setName(model?.name ?? "");
    setCategory(model?.category ?? "CARTRIDGE");
    setVendor(model?.vendor ?? "");
    setCompatibleWith(model?.compatibleWith ?? "");
    setNotes(model?.notes ?? "");

    setError(null);
    setFieldErrors(null);
  }, [open, model]);

  // Поддерживаем закрытие модального окна клавишей Escape.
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
   * Отправляет форму на создание или обновление модели.
   */
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setFieldErrors(null);

    try {
      const payload = {
        name: name.trim(),
        category,
        vendor: vendor.trim() || undefined,
        compatibleWith: compatibleWith.trim() || undefined,
        notes: notes.trim() || undefined,
      } satisfies CreatePartModelInput;

      if (model) {
        // При редактировании используем схему частичного обновления.
        const parsed = updatePartModelSchema.safeParse(payload);

        if (!parsed.success) {
          setFieldErrors(getFieldErrors(parsed.error));
          return;
        }

        const result = await updatePartModel(
          model.id,
          parsed.data,
        );

        if (!result.ok) {
          setError(result.error);
          setFieldErrors(result.fieldErrors ?? null);
          toast.error(result.error);
          return;
        }

        toast.success("Модель обновлена");
      } else {
        // При создании обязательны название и категория.
        const parsed = createPartModelSchema.safeParse(payload);

        if (!parsed.success) {
          setFieldErrors(getFieldErrors(parsed.error));
          return;
        }

        const result = await createPartModel(parsed.data);

        if (!result.ok) {
          setError(result.error);
          setFieldErrors(result.fieldErrors ?? null);
          toast.error(result.error);
          return;
        }

        toast.success("Модель создана");
      }

      onSuccess?.();
      onOpenChange(false);
    } catch (submitError: unknown) {
      console.error("[ModelFormDialog]", submitError);

      const message =
        "Не удалось сохранить модель. Попробуйте ещё раз.";

      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) {
    return null;
  }

  const inputClass =
    "w-full";

  const textareaClass =
    "w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

  const fieldErrorClass =
    "mt-1 text-xs text-red-600 dark:text-red-400";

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
        aria-labelledby="model-dialog-title"
        className="my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        {/* Заголовок */}
        <div className="flex items-center justify-between gap-4">
          <h2
            id="model-dialog-title"
            className="text-lg font-semibold tracking-tight"
          >
            {model ? "Редактировать модель" : "Новая модель"}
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
          {model
            ? "Измените характеристики модели комплектующего."
            : "Заполните информацию о новой модели комплектующего."}
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-4"
        >
          {/* Название */}
          <div>
            <label
              htmlFor="model-name"
              className="mb-1.5 block text-sm font-medium"
            >
              Название <span className="text-red-500">*</span>
            </label>

            <Input
              id="model-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearErrors();
              }}
              placeholder="CF283A (HP 85A)"
              maxLength={120}
              required
              disabled={isSubmitting}
              autoFocus
              aria-invalid={!!fieldErrors?.name}
              className={inputClass}
            />

            {fieldErrors?.name?.[0] && (
              <p className={fieldErrorClass}>
                {fieldErrors.name[0]}
              </p>
            )}
          </div>

          {/* Категория */}
          <div>
            <label
              htmlFor="model-category"
              className="mb-1.5 block text-sm font-medium"
            >
              Категория <span className="text-red-500">*</span>
            </label>

            <select
              id="model-category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as PartCategory);
                clearErrors();
              }}
              disabled={isSubmitting}
              className={SELECT_CLASS}
              required
            >
              {CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            {fieldErrors?.category?.[0] && (
              <p className={fieldErrorClass}>
                {fieldErrors.category[0]}
              </p>
            )}
          </div>

          {/* Вендор */}
          <div>
            <label
              htmlFor="model-vendor"
              className="mb-1.5 block text-sm font-medium"
            >
              Вендор
            </label>

            <Input
              id="model-vendor"
              value={vendor}
              onChange={(event) => {
                setVendor(event.target.value);
                clearErrors();
              }}
              placeholder="HP, Canon, Kyocera…"
              maxLength={60}
              disabled={isSubmitting}
            />

            {fieldErrors?.vendor?.[0] && (
              <p className={fieldErrorClass}>
                {fieldErrors.vendor[0]}
              </p>
            )}
          </div>

          {/* Совместимость */}
          <div>
            <label
              htmlFor="model-compatible"
              className="mb-1.5 block text-sm font-medium"
            >
              Совместимые модели МФУ
            </label>

            <textarea
              id="model-compatible"
              rows={2}
              value={compatibleWith}
              onChange={(event) => {
                setCompatibleWith(event.target.value);
                clearErrors();
              }}
              placeholder="LaserJet Pro M125/M201/M225"
              maxLength={500}
              disabled={isSubmitting}
              className={textareaClass}
            />

            {fieldErrors?.compatibleWith?.[0] && (
              <p className={fieldErrorClass}>
                {fieldErrors.compatibleWith[0]}
              </p>
            )}
          </div>

          {/* Заметки */}
          <div>
            <label
              htmlFor="model-notes"
              className="mb-1.5 block text-sm font-medium"
            >
              Заметки
            </label>

            <textarea
              id="model-notes"
              rows={3}
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                clearErrors();
              }}
              placeholder="Дополнительная информация о модели..."
              maxLength={1000}
              disabled={isSubmitting}
              className={textareaClass}
            />

            {fieldErrors?.notes?.[0] && (
              <p className={fieldErrorClass}>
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
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Сохранение…"
                : model
                  ? "Сохранить"
                  : "Создать"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
