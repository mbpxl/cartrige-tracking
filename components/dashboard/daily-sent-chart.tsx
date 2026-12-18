// components/dashboard/daily-sent-chart.tsx

type DailySentChartProps = {
  data: Array<{
    date: string;
    count: number;
  }>;
  total: number;
};

/**
 * Отображает количество отправленных в ремонт позиций
 * за последние 30 дней в виде CSS-диаграммы.
 */
export function DailySentChart({
  data,
  total,
}: DailySentChartProps) {
  const max = Math.max(
    ...data.map((item) => item.count),
    1,
  );

  const hasData = data.some((item) => item.count > 0);

  const firstDate = data[0]?.date;
  const lastDate = data[data.length - 1]?.date;

  // Форматируем дату напрямую из YYYY-MM-DD,
  // чтобы избежать смещения из-за UTC при использовании new Date().
  const formatShortDate = (date: string | undefined): string => {
    if (!date) {
      return "—";
    }

    return date.split("-").reverse().slice(0, 2).join(".");
  };

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {/* Заголовок */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight">
            Отправлено в ремонт
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            За последние 30 дней
          </p>
        </div>

        <p className="text-2xl font-semibold tabular-nums tracking-tight">
          {total.toLocaleString("ru-RU")}
        </p>
      </div>

      {/* График */}
      <div
        className="mt-5 flex h-32 items-end gap-[3px]"
        role="img"
        aria-label={`Количество отправленных в ремонт позиций за последние 30 дней: ${total}`}
      >
        {data.map((item) => {
          const isZero = item.count === 0;

          const height = isZero
            ? "2px"
            : `${Math.max((item.count / max) * 100, 8)}%`;

          return (
            <div
              key={item.date}
              title={`${item.date}: ${item.count}`}
              className={
                isZero
                  ? "min-w-0 flex-1 rounded-t bg-zinc-200 dark:bg-zinc-800"
                  : "min-w-0 flex-1 rounded-t bg-indigo-500/80 transition-colors hover:bg-indigo-500 dark:bg-indigo-400/70"
              }
              style={{
                height,
              }}
            />
          );
        })}
      </div>

      {/* Подписи периода */}
      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>{formatShortDate(firstDate)}</span>
        <span>{formatShortDate(lastDate)}</span>
      </div>

      {!hasData && (
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Пока нет отправок за этот период
        </p>
      )}
    </section>
  );
}