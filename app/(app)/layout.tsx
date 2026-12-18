// app/(app)/layout.tsx

import { Suspense, type ReactNode } from "react";

import { requireUser } from "@/lib/auth-guards";

import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";

async function AuthenticatedContent({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const user = await requireUser();

  return (
    <>
      <Header
        user={{
          username: user.username,
          role: user.role,
        }}
      />

      <main className="flex-1 p-4 md:p-6 print:p-0 print:bg-white dark:print:bg-white">
        {children}
      </main>
    </>
  );
}

/**
 * Layout авторизованной части приложения.
 * Проверяет сессию пользователя и отображает общую навигацию.
 */
export default function AppLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950 print:block print:bg-white dark:print:bg-white">
      <Suspense fallback={<div className="w-60 border-r border-zinc-200 dark:border-zinc-800 hidden md:block" />}>
        <Sidebar />
      </Suspense>

      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense
          fallback={
            <div className="h-14 border-b bg-background/50" aria-hidden />
          }
        >
          <AuthenticatedContent>{children}</AuthenticatedContent>
        </Suspense>
      </div>
    </div>
  );
}

