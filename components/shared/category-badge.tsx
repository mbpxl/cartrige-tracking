// components/shared/category-badge.tsx

import type { PartCategory } from "@/app/generated/prisma/enums";

import {
  Droplet,
  Layers,
  Flame,
  FlaskConical,
  Package,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<PartCategory, string> = {
  CARTRIDGE: "Картридж",
  DRUM: "Фотобарабан",
  FUSER: "Печка",
  DEVELOPER: "Девелопер",
  OTHER: "Другое",
};

const CATEGORY_ICONS: Record<PartCategory, LucideIcon> = {
  CARTRIDGE: Droplet,
  DRUM: Layers,
  FUSER: Flame,
  DEVELOPER: FlaskConical,
  OTHER: Package,
};

type CategoryBadgeProps = {
  category: PartCategory;
  className?: string;
  showLabel?: boolean;
};

/**
 * Отображает категорию комплектующего с соответствующей иконкой.
 */
export function CategoryBadge({
  category,
  className,
  showLabel = true,
}: CategoryBadgeProps) {
  const Icon = CATEGORY_ICONS[category];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
        className,
      )}
    >
      <Icon size={15} className="shrink-0 text-muted-foreground" />
      {showLabel && <span>{CATEGORY_LABELS[category]}</span>}
    </span>
  );
}