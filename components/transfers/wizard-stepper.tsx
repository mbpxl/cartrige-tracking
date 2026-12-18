'use client';

import { Check } from 'lucide-react';

type WizardStep = {
  number: 1 | 2 | 3;
  title: string;
};

type WizardStepperProps = {
  currentStep: 1 | 2 | 3;
  steps: WizardStep[];
};

/**
 * Отображает прогресс прохождения шагов мастера создания акта.
 */
export function WizardStepper({
  currentStep,
  steps,
}: WizardStepperProps) {
  return (
    <ol className="mb-6 flex items-center gap-2">
      {steps.map((step, index) => {
        const isCompleted = step.number < currentStep;
        const isCurrent = step.number === currentStep;

        return (
          <li
            key={step.number}
            className="flex min-w-0 flex-1 items-center gap-2"
            aria-current={isCurrent ? 'step' : undefined}
          >
            <div className="flex shrink-0 items-center gap-2">
              <div
                className={[
                  'flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium',
                  isCompleted
                    ? 'bg-emerald-600 text-white'
                    : isCurrent
                      ? 'bg-indigo-600 text-white'
                      : 'bg-zinc-200 text-muted-foreground dark:bg-zinc-800',
                ].join(' ')}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  step.number
                )}
              </div>

              <span
                className={[
                  'hidden truncate text-sm sm:block',
                  isCurrent
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground',
                ].join(' ')}
              >
                {step.title}
              </span>
            </div>

            {index < steps.length - 1 && (
              <div
                className={[
                  'h-px min-w-3 flex-1',
                  isCompleted
                    ? 'bg-emerald-600'
                    : 'bg-zinc-200 dark:bg-zinc-800',
                ].join(' ')}
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}