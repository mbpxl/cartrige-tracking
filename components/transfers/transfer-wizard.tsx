'use client';

import { useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import type { TransferType } from '@/app/generated/prisma/enums';
import type { PartItemListItem } from '@/lib/queries/types';

import { createTransfer } from '@/app/actions/transfers';
import { getTransferCandidates } from '@/app/actions/transfer-candidates';

import { Button } from '@/components/ui/button';
import { StepConfirm } from '@/components/transfers/step-confirm';
import { StepItemsSelection } from '@/components/transfers/step-items-selection';
import { StepTypeMetadata } from '@/components/transfers/step-type-metadata';
import { WizardStepper } from '@/components/transfers/wizard-stepper';

type TransferWizardProps = {
  initialType?: TransferType;
  initialItemIds?: string[];
};

type WizardStep = 1 | 2 | 3;

/**
 * Мастер создания акта: реквизиты, выбор позиций и подтверждение.
 */
export function TransferWizard({
  initialType,
  initialItemIds,
}: TransferWizardProps) {
  const router = useRouter();

  const [step, setStep] = useState<WizardStep>(1);
  const [type, setType] = useState<TransferType | null>(
    initialType ?? null
  );

  const [occurredAt, setOccurredAt] = useState(() =>
    format(new Date(), 'yyyy-MM-dd')
  );

  const [driverName, setDriverName] = useState('');
  const [contractor, setContractor] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [notes, setNotes] = useState('');

  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(
    () => new Set(initialItemIds ?? [])
  );

  const [candidates, setCandidates] = useState<PartItemListItem[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [candidatesError, setCandidatesError] = useState<string | null>(null);

  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadedTypeRef = useRef<TransferType | null>(null);
  const loadRequestRef = useRef(0);

  const selectedItems = useMemo(
    () => candidates.filter((item) => selectedItemIds.has(item.id)),
    [candidates, selectedItemIds]
  );

  /**
   * Проверяет обязательные поля первого шага.
   */
  const validateStep1 = (): string | null => {
    if (!type) {
      return 'Выберите тип акта';
    }

    if (!occurredAt) {
      return 'Укажите дату акта';
    }


    return null;
  };

  /**
   * Загружает кандидатов для выбранного типа акта.
   *
   * Предыдущие запросы игнорируются, если пользователь успел
   * изменить тип акта или повторно запросить список.
   */
  const loadCandidates = async (
    forType: TransferType
  ): Promise<void> => {
    const requestId = ++loadRequestRef.current;

    loadedTypeRef.current = null;
    setCandidatesLoading(true);
    setCandidatesError(null);

    try {
      const result = await getTransferCandidates(forType);

      if (requestId !== loadRequestRef.current) {
        return;
      }

      if (!result.ok) {
        setCandidatesError(result.error);
        return;
      }

      setCandidates(result.data);
      loadedTypeRef.current = forType;

      const availableIds = new Set(result.data.map((item) => item.id));

      setSelectedItemIds((previous) => {
        const next = new Set(
          Array.from(previous).filter((id) => availableIds.has(id))
        );

        return next;
      });
    } catch (error) {
      if (requestId !== loadRequestRef.current) {
        return;
      }

      console.error('[TransferWizard] Ошибка загрузки кандидатов:', error);
      setCandidatesError('Не удалось загрузить список позиций');
    } finally {
      if (requestId === loadRequestRef.current) {
        setCandidatesLoading(false);
      }
    }
  };

  /**
   * Переходит ко второму шагу после проверки реквизитов.
   */
  const handleNextFromStep1 = (): void => {
    const error = validateStep1();

    if (error) {
      setStep1Error(error);
      return;
    }

    if (!type) {
      return;
    }

    setStep1Error(null);
    setStep(2);

    if (loadedTypeRef.current !== type) {
      void loadCandidates(type);
    }
  };

  /**
   * Переходит к подтверждению, если выбрана хотя бы одна загруженная позиция.
   */
  const handleNextFromStep2 = (): void => {
    if (selectedItems.length === 0) {
      return;
    }

    setSubmitError(null);
    setStep(3);
  };

  /**
   * Возвращает на предыдущий шаг или на список актов.
   */
  const handleBack = (): void => {
    if (isSubmitting) {
      return;
    }

    if (step === 1) {
      router.push('/transfers');
      return;
    }

    setStep((currentStep) => (currentStep === 3 ? 2 : 1));
  };

  /**
   * Изменяет тип акта и сбрасывает кандидатов, загруженных для другого типа.
   */
  const handleTypeChange = (nextType: TransferType): void => {
    if (nextType !== type) {
      loadRequestRef.current += 1;
      loadedTypeRef.current = null;

      setCandidates([]);
      setCandidatesError(null);
      setCandidatesLoading(false);
    }

    setType(nextType);
    setStep1Error(null);
  };

  /**
   * Переключает выбор отдельной позиции.
   */
  const handleToggleItem = (id: string): void => {
    setSelectedItemIds((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  /**
   * Выбирает все доступные позиции из загруженного списка.
   */
  const handleSelectAll = (): void => {
    setSelectedItemIds(new Set(candidates.map((item) => item.id)));
  };

  /**
   * Снимает выбор со всех позиций.
   */
  const handleClearAll = (): void => {
    setSelectedItemIds(new Set());
  };

  /**
   * Создаёт акт с выбранными реквизитами и позициями.
   */
  const handleSubmit = async (): Promise<void> => {
    if (!type || isSubmitting || selectedItems.length === 0) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await createTransfer({
        type,
        occurredAt: new Date(`${occurredAt}T12:00:00`),
        driverName: driverName.trim() || undefined,
        contractor: contractor.trim() || undefined,
        documentNumber: documentNumber.trim() || undefined,
        notes: notes.trim() || undefined,
        itemIds: Array.from(selectedItemIds),
      });

      if (!result.ok) {
        setSubmitError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success('Акт создан');
      router.push(`/transfers/${result.data.id}`);
      router.refresh();
    } catch (error) {
      console.error('[TransferWizard] Ошибка создания акта:', error);

      const message = 'Не удалось создать акт. Попробуйте ещё раз.';

      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = [
    { number: 1 as const, title: 'Тип и реквизиты' },
    { number: 2 as const, title: 'Позиции' },
    { number: 3 as const, title: 'Подтверждение' },
  ];

  const isNextDisabled =
    step === 2 &&
    (
      candidatesLoading ||
      candidatesError !== null ||
      selectedItems.length === 0
    );

  return (
    <div className="max-w-3xl">
      <WizardStepper currentStep={step} steps={steps} />

      {step === 1 && (
        <StepTypeMetadata
          type={type}
          onTypeChange={handleTypeChange}
          occurredAt={occurredAt}
          onOccurredAtChange={(value) => {
            setOccurredAt(value);
            setStep1Error(null);
          }}
          contractor={contractor}
          onContractorChange={setContractor}
          documentNumber={documentNumber}
          onDocumentNumberChange={setDocumentNumber}
          notes={notes}
          onNotesChange={setNotes}
          error={step1Error}
        />
      )}

      {step === 2 && type && (
        <StepItemsSelection
          candidates={candidates}
          loading={candidatesLoading}
          error={candidatesError}
          selectedIds={selectedItemIds}
          onToggle={handleToggleItem}
          onSelectAll={handleSelectAll}
          onClearAll={handleClearAll}
          onRetry={() => {
            void loadCandidates(type);
          }}
          type={type}
          initialItemIds={initialItemIds}
        />
      )}

      {step === 3 && type && (
        <StepConfirm
          type={type}
          occurredAt={occurredAt}
          driverName={driverName}
          contractor={contractor}
          documentNumber={documentNumber}
          notes={notes}
          items={selectedItems}
          error={submitError}
        />
      )}

      <div className="mt-6 flex justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <Button
          type="button"
          variant="outline"
          onClick={handleBack}
          disabled={isSubmitting}
        >
          {step === 1 ? 'Отмена' : 'Назад'}
        </Button>

        {step < 3 ? (
          <Button
            type="button"
            onClick={
              step === 1
                ? handleNextFromStep1
                : handleNextFromStep2
            }
            disabled={isNextDisabled || isSubmitting}
          >
            Далее
          </Button>
        ) : (
          <Button
            type="button"
            onClick={() => {
              void handleSubmit();
            }}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Создание…' : 'Создать акт'}
          </Button>
        )}
      </div>
    </div>
  );
}