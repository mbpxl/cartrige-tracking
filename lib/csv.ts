// lib/csv.ts

/**
 * Преобразует значение в безопасную CSV-ячейку.
 * Boolean преобразуется в «да» / «нет», даты — в ISO-строки.
 */
export function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  let result: string;

  if (value instanceof Date) {
    result = value.toISOString();
  } else if (typeof value === "boolean") {
    result = value ? "да" : "нет";
  } else {
    result = String(value);
  }

  // Экранируем кавычки и заключаем ячейку в кавычки,
  // если внутри присутствуют разделитель или символы переноса строк.
  if (/[;"\n\r]/.test(result)) {
    return `"${result.replace(/"/g, '""')}"`;
  }

  return result;
}

/**
 * Собирает CSV из массива строк.
 * Использует разделитель ;, CRLF и BOM для совместимости с Excel.
 */
export function toCsv(rows: unknown[][]): string {
  const content = rows
    .map((row) => row.map(escapeCsv).join(";"))
    .join("\r\n");

  return `\uFEFF${content}`;
}

/**
 * Создаёт HTTP-ответ с CSV-файлом для скачивания.
 * Использует UTF-8, BOM и запрещает кэширование результата.
 */
export function csvResponse(
  filename: string,
  rows: unknown[][],
): Response {
  return new Response(toCsv(rows), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}