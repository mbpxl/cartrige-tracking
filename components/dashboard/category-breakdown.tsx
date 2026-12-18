// components/dashboard/category-breakdown.tsx

import type { PartCategory } from "@/app/generated/prisma/enums";

import type { CategoryStatusBreakdown } from "@/lib/queries/types";

import { CategoryBadge } from "@/components/shared/category-badge";

type CategoryBreakdownProps = {
  byCategory: CategoryStatusBreakdown;
};

const CATEGORIES: PartCategory[] = [
  "CARTRIDGE",
  "DRUM",
  "FUSER",
  "DEVELOPER",
  "OTHER",
];

const COLUMNS = [
  {
    key: "ON_SHELF",
    label: "Стеллаж",
  },
  {
    key: "IN_REPAIR_BOX",
    label: "Коробка",
  },
  {
    key: "IN_REPAIR",
    label: "Ремонт",
  },
  {
    key: "WRITTEN_OFF",
    label: "Списано",
  },
] as const;

/**
 * Отображает распределение комплектующих по категориям и статусам.
 */
export function CategoryBreakdown({
  byCategory,
}: CategoryBreakdownProps) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-base font-semibold tracking-tight">
        По категориям
      </h2>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th className="pb-3 text-left font-medium">
                Категория
              </th>

              {COLUMNS.map((column) => (
                <th
                  key={column.key}
                  className="whitespace-nowrap pb-3 text-right font-medium"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {CATEGORIES.map((category) => (
              <tr
                key={category}
                className="border-t border-zinc-200 dark:border-zinc-800"
              >
                <td className="py-3 pr-3">
                  <CategoryBadge category={category} />
                </td>

                {COLUMNS.map((column) => {
                  const value = byCategory[category][column.key];

                  return (
                    <td
                      key={column.key}
                      className={`py-3 text-right tabular-nums ${value === 0
                          ? "text-muted-foreground"
                          : "font-medium"
                        }`}
                    >
                      {value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}