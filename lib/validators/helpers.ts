/**
 * Преобразует пустые и состоящие из пробелов строки в undefined.
 * Используется для необязательных полей HTML-форм.
 */
export const emptyToUndefined = (value: unknown): unknown => {
  return typeof value === "string" && value.trim() === ""
    ? undefined
    : value;
};