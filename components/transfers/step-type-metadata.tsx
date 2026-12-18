'use client';

import {
  Check,
  PackageCheck,
  Send,
  Trash2,
} from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';
import type { TransferType } from '@/app/generated/prisma/enums';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type TransferTypeOption = {
  value: TransferType;
  title: string;
  description: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconClassName: string;
  iconWrapperClassName: string;
};

const transferTypeOptions: TransferTypeOption[] = [
  {
    value: 'TO_REPAIR',
    title: 'Отправка в ремонт',
    description: 'Позиции из коробки уезжают к подрядчику',
    icon: Send,
    iconClassName: 'text-sky-600 dark:text-sky-400',
    iconWrapperClassName: 'bg-sky-100 dark:bg-sky-950/60',
  },
  {
    value: 'FROM_REPAIR',
    title: 'Поступление из ремонта',
    description: 'Заправленные позиции возвращаются на стеллаж',
    icon: PackageCheck,
    iconClassName: 'text-emerald-600 dark:text-emerald-400',
    iconWrapperClassName: 'bg-emerald-100 dark:bg-emerald-950/60',
  },
  {
    value: 'WRITE_OFF',
    title: 'Списание',
    description: 'Вывести позиции из оборота навсегда',
    icon: Trash2,
    iconClassName: 'text-red-600 dark:text-red-400',
    iconWrapperClassName: 'bg-red-100 dark:bg-red-950/60',
  },
];

type StepTypeMetadataProps = {
  type: TransferType | null;
  onTypeChange: (type: TransferType) => void;

  occurredAt: string;
  onOccurredAtChange: (value: string) => void;

  contractor: string;
  onContractorChange: (value: string) => void;

  documentNumber: string;
  onDocumentNumberChange: (value: string) => void;

  notes: string;
  onNotesChange: (value: string) => void;

  error: string | null;
};

/**
 * Первый шаг мастера: выбор типа акта и заполнение его реквизитов.
 */
export function StepTypeMetadata({
  type,
  onTypeChange,
  occurredAt,
  onOccurredAtChange,
  contractor,
  onContractorChange,
  documentNumber,
  onDocumentNumberChange,
  notes,
  onNotesChange,
  error,
}: StepTypeMetadataProps) {
  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold">
        Шаг 1. Тип акта и реквизиты
      </h2>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
        >
          {error}
        </div>
      )}

      <div className="mb-6 space-y-2">
        {transferTypeOptions.map((option) => {
          const selected = type === option.value;
          const Icon = option.icon;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onTypeChange(option.value)}
              aria-pressed={selected}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors',
                selected
                  ? 'border-indigo-500 bg-indigo-50 dark:border-indigo-600 dark:bg-indigo-950/40'
                  : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700'
              )}
            >
              <div
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                  option.iconWrapperClassName
                )}
              >
                <Icon
                  className={cn('h-5 w-5', option.iconClassName)}
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="font-medium">{option.title}</div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {option.description}
                </p>
              </div>

              <div
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                  selected
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-zinc-300 dark:border-zinc-600'
                )}
              >
                {selected && (
                  <Check className="h-3 w-3" aria-hidden="true" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="transfer-occurred-at"
            className="text-sm font-medium"
          >
            Дата акта
          </label>

          <input
            id="transfer-occurred-at"
            type="date"
            value={occurredAt}
            onChange={(event) => onOccurredAtChange(event.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="transfer-contractor"
            className="text-sm font-medium"
          >
            Компания-подрядчик
          </label>

          <Input
            id="transfer-contractor"
            value={contractor}
            onChange={(event) => onContractorChange(event.target.value)}
            placeholder="ООО Сервис-Принт"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="transfer-document-number"
            className="text-sm font-medium"
          >
            Номер документа
          </label>

          <Input
            id="transfer-document-number"
            value={documentNumber}
            onChange={(event) => onDocumentNumberChange(event.target.value)}
            placeholder="А-001"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="transfer-notes" className="text-sm font-medium">
            Примечание
          </label>

          <textarea
            id="transfer-notes"
            rows={3}
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            placeholder="Дополнительная информация..."
            className="w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>
      </div>
    </section>
  );
}