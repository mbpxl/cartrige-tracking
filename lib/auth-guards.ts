// lib/auth-guards.ts

import { auth } from "@/auth";
import type { UserRole } from "@/app/generated/prisma/enums";

/**
 * Данные авторизованного пользователя,
 * доступные в серверных функциях.
 */
export type SessionUser = {
  id: string;
  username: string;
  role: UserRole;
};

/**
 * Ошибка авторизации или недостатка прав.
 */
export class AuthError extends Error {
  constructor(
    public code: "UNAUTHORIZED" | "FORBIDDEN",
    message?: string,
  ) {
    super(message ?? code);

    this.name = "AuthError";

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Возвращает текущего авторизованного пользователя.
 * Если сессии нет, возвращает null.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth();

  if (!session?.user) {
    return null;
  }

  return {
    id: session.user.id,
    username: session.user.username,
    role: session.user.role,
  };
}

/**
 * Проверяет наличие авторизации.
 * Бросает AuthError, если пользователь не вошёл в систему.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new AuthError(
      "UNAUTHORIZED",
      "Требуется авторизация",
    );
  }

  return user;
}

/**
 * Проверяет, что текущий пользователь является администратором.
 * Бросает AuthError, если прав администратора недостаточно.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();

  if (user.role !== "ADMIN") {
    throw new AuthError(
      "FORBIDDEN",
      "Недостаточно прав",
    );
  }

  return user;
}

/**
 * Проверяет, является ли ошибка экземпляром AuthError.
 */
export function isAuthError(err: unknown): err is AuthError {
  return err instanceof AuthError;
}