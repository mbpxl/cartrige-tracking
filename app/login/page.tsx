"use client";

// app/login/page.tsx

import { useActionState } from "react";
import { Printer } from "lucide-react";

import {
  authenticate,
  type AuthFormState,
} from "./actions";

/**
 * Страница авторизации Toner Tracking.
 * Позволяет войти в систему по логину и паролю.
 */
export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(
    authenticate,
    { error: null } as AuthFormState,
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {/* Шапка карточки */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
            <Printer className="size-6" />
          </div>

          <h1 className="mt-4 text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Toner Tracking
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Вход в систему
          </p>
        </div>

        {/* Форма авторизации */}
        <form action={formAction} className="mt-6 space-y-4">
          {/* Логин */}
          <div>
            <label
              htmlFor="username"
              className="mb-1.5 block text-sm font-medium text-zinc-900 dark:text-zinc-100"
            >
              Логин
            </label>

            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              autoFocus
              disabled={isPending}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              placeholder="admin"
            />
          </div>

          {/* Пароль */}
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-zinc-900 dark:text-zinc-100"
            >
              Пароль
            </label>

            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={isPending}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              placeholder="••••••••"
            />
          </div>

          {/* Сообщение об ошибке */}
          {state.error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
            >
              {state.error}
            </div>
          )}

          {/* Кнопка входа */}
          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Вход…" : "Войти"}
          </button>
        </form>
      </div>
    </main>
  );
}