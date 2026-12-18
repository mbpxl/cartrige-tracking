// lib/utils.ts

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import {
  format,
  formatDistanceToNow,
  isValid,
  parseISO,
} from "date-fns";

import { ru } from "date-fns/locale";

/**
 * Объединяет Tailwind-классы и удаляет конфликтующие классы.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Форматирует дату в формате DD.MM.YYYY.
 * Например: 17.12.2026.
 */
export function formatDate(date: Date | string): string {
  const parsedDate =
    typeof date === "string" ? parseISO(date) : date;

  if (!isValid(parsedDate)) {
    return "—";
  }

  return format(parsedDate, "dd.MM.yyyy", {
    locale: ru,
  });
}

/**
 * Форматирует дату и время.
 * Например: 17.12.2026 14:30.
 */
export function formatDateTime(date: Date | string): string {
  const parsedDate =
    typeof date === "string" ? parseISO(date) : date;

  if (!isValid(parsedDate)) {
    return "—";
  }

  return format(parsedDate, "dd.MM.yyyy HH:mm", {
    locale: ru,
  });
}

/**
 * Возвращает относительное время на русском языке.
 * Например: 5 дней назад.
 */
export function formatRelativeRu(date: Date | string): string {
  const parsedDate =
    typeof date === "string" ? parseISO(date) : date;

  if (!isValid(parsedDate)) {
    return "—";
  }

  return formatDistanceToNow(parsedDate, {
    addSuffix: true,
    locale: ru,
  });
}

/**
 * Склоняет существительное в зависимости от числа.
 * Например: 1 позиция, 2 позиции, 5 позиций.
 */
export function formatPlural(
  n: number,
  forms: [string, string, string],
): string {
  if (!Number.isFinite(n)) {
    return `${n} ${forms[2]}`;
  }

  const absolute = Math.abs(Math.trunc(n));
  const mod100 = absolute % 100;
  const mod10 = absolute % 10;

  if (mod100 >= 11 && mod100 <= 14) {
    return `${n} ${forms[2]}`;
  }

  if (mod10 === 1) {
    return `${n} ${forms[0]}`;
  }

  if (mod10 >= 2 && mod10 <= 4) {
    return `${n} ${forms[1]}`;
  }

  return `${n} ${forms[2]}`;
}

/**
 * Обрезает строку до заданной длины с добавлением многоточия.
 * Максимальная длина учитывает символ многоточия.
 */
export function truncate(str: string, max: number): string {
  if (max <= 0) {
    return "";
  }

  if (str.length <= max) {
    return str;
  }

  return `${str.slice(0, max - 1)}…`;
}

/**
 * Безопасно преобразует дату из формы в объект Date.
 * Поддерживает Date и строки YYYY-MM-DD.
 * Возвращает undefined при пустом или некорректном значении.
 */
export function parseDateInput(
  value: string | Date | null | undefined,
): Date | undefined {
  if (value == null || value === "") {
    return undefined;
  }

  if (value instanceof Date) {
    return isValid(value)
      ? new Date(value.getTime())
      : undefined;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }

  const parsedDate = parseISO(value);

  return isValid(parsedDate) ? parsedDate : undefined;
}