// lib/action-result.ts

import { ZodError } from "zod";

/**
 * Единый тип результата Server Actions.
 * Позволяет одинаково обрабатывать успешные ответы и ошибки валидации.
 */
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | {
    ok: false;
    error: string;
    fieldErrors?: Record<string, string[]>;
  };

/**
 * Создаёт успешный результат Server Action.
 */
export function ok<T>(data: T): ActionResult<T> {
  return {
    ok: true,
    data,
  };
}

/**
 * Создаёт результат с ошибкой и необязательными ошибками отдельных полей.
 */
export function fail(
  error: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<never> {
  return {
    ok: false,
    error,
    ...(fieldErrors ? { fieldErrors } : {}),
  };
}

/**
 * Преобразует ошибку Zod в единый формат ActionResult.
 * Сообщения группируются по полям формы.
 */
export function fromZodError(err: ZodError): ActionResult<never> {
  const flattened = err.flatten().fieldErrors;
  const fieldErrors: Record<string, string[]> = {};

  for (const field of Object.keys(flattened)) {
    const messages = flattened[field as keyof typeof flattened];

    //@ts-ignore
    if (messages && messages.length > 0) {
      fieldErrors[field] = [...messages];
    }
  }

  return fail(
    err.issues[0]?.message ?? "Ошибка валидации",
    fieldErrors,
  );
}