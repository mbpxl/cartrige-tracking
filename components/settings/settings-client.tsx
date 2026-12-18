
'use client';

import { useState, type FormEvent } from 'react';

import {
  Download,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { changePassword } from '@/app/actions/users';

/**
 * Свойства клиентской страницы настроек.
 */
interface SettingsClientProps {
  user: {
    username: string;
    role: 'ADMIN' | 'VIEWER';
  };
}

/**
 * Клиентская страница настроек приложения.
 *
 * Отображает информацию об учётной записи,
 * позволяет сменить пароль и скачать CSV-экспорты.
 */
export function SettingsClient({
  user,
}: SettingsClientProps) {
  const [current, setCurrent] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [currentPasswordError, setCurrentPasswordError] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Обрабатывает отправку формы смены пароля.
   *
   * Выполняет предварительную клиентскую проверку,
   * вызывает Server Action и обрабатывает его результат.
   */
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError(null);
    setCurrentPasswordError(null);

    if (!current.trim() || !newPass || !confirm) {
      setError('Заполните все поля');
      return;
    }

    if (newPass.length < 8) {
      setError('Новый пароль должен содержать минимум 8 символов');
      return;
    }

    if (newPass.length > 100) {
      setError('Новый пароль слишком длинный');
      return;
    }

    if (newPass !== confirm) {
      setError('Новые пароли не совпадают');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await changePassword({
        currentPassword: current,
        newPassword: newPass,
      });

      if (res.ok) {
        toast.success('Пароль изменён');

        setCurrent('');
        setNewPass('');
        setConfirm('');

        setError(null);
        setCurrentPasswordError(null);
      } else {
        setError(res.error);

        const fieldError =
          res.fieldErrors?.currentPassword?.[0] ?? null;

        setCurrentPasswordError(fieldError);

        toast.error(res.error);
      }
    } catch {
      const message =
        'Не удалось изменить пароль. Попробуйте ещё раз.';

      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Учётная запись */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-4 text-base font-semibold">
          Учётная запись
        </h2>

        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">
              Логин
            </span>

            <span className="font-medium">
              {user.username}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">
              Роль
            </span>

            {user.role === 'ADMIN' ? (
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                Администратор
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                Наблюдатель
              </span>
            )}
          </div>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Пароль можно сменить ниже. Выход из системы — в меню
          пользователя в правом верхнем углу.
        </p>
      </section>

      {/* Смена пароля */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-4 text-base font-semibold">
          Смена пароля
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="current-password">
              Текущий пароль
            </Label>

            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(event) => {
                setCurrent(event.target.value);
                setCurrentPasswordError(null);
                setError(null);
              }}
              aria-invalid={Boolean(currentPasswordError)}
              aria-describedby={
                currentPasswordError
                  ? 'current-password-error'
                  : undefined
              }
            />

            {currentPasswordError && (
              <p
                id="current-password-error"
                className="text-xs text-red-600 dark:text-red-400"
              >
                {currentPasswordError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-password">
              Новый пароль
            </Label>

            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={newPass}
              onChange={(event) => {
                setNewPass(event.target.value);
                setError(null);
              }}
            />

            <p className="text-xs text-muted-foreground">
              Минимум 8 символов
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">
              Повторите новый пароль
            </Label>

            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                setError(null);
              }}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
            >
              {error}
            </div>
          )}

          <Button
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? 'Сохранение…'
              : 'Изменить пароль'}
          </Button>
        </form>
      </section>

      {/* Экспорт данных */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-1 text-base font-semibold">
          Экспорт данных
        </h2>

        <p className="text-xs text-muted-foreground">
          CSV-файлы (открываются в Excel)
        </p>

        <div className="mt-3">
          <div className="flex items-center justify-between gap-4 border-b border-zinc-200 py-3 last:border-b-0 dark:border-zinc-800">
            <div className="min-w-0">
              <p className="text-sm font-medium">
                Инвентарь
              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Все позиции с текущими статусами и локациями
              </p>
            </div>

            <a
              href="/api/export/inventory"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800"
            >
              <Download size={14} />
              Скачать CSV
            </a>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-zinc-200 py-3 last:border-b-0 dark:border-zinc-800">
            <div className="min-w-0">
              <p className="text-sm font-medium">
                Акты
              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Все акты и их позиции (плоский список)
              </p>
            </div>

            <a
              href="/api/export/transfers"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800"
            >
              <Download size={14} />
              Скачать CSV
            </a>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-zinc-200 py-3 last:border-b-0 dark:border-zinc-800">
            <div className="min-w-0">
              <p className="text-sm font-medium">
                История движений
              </p>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Все изменения статусов с причинами
              </p>
            </div>

            <a
              href="/api/export/movements"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800"
            >
              <Download size={14} />
              Скачать CSV
            </a>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Экспорт использует вашу текущую сессию. Если сессия
          истекла — откроется страница входа.
        </p>
      </section>

      {/* О приложении */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-medium">
          Toner Tracking
        </h2>

        <p className="mt-0.5 text-xs text-muted-foreground">
          Учёт картриджей и комплектующих МФУ
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          Версия v0.1.0
        </p>
      </section>
    </div>
  );
}
