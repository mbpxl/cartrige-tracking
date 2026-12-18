"use server";

// app/login/actions.ts

import { signIn } from "@/auth";
import { AuthError } from "next-auth";

/**
 * Состояние формы авторизации.
 */
export type AuthFormState = {
  error: string | null;
};

/**
 * Выполняет авторизацию пользователя по логину и паролю.
 *
 * При успешном входе NextAuth перенаправляет пользователя на главную страницу.
 * При ошибке CredentialsSignin возвращает понятное сообщение для формы.
 */
export async function authenticate(
  prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const username = formData.get("username")?.toString().trim() ?? "";
  const password = formData.get("password")?.toString() ?? "";

  if (!username || !password) {
    return {
      error: "Введите логин и пароль",
    };
  }

  try {
    await signIn("credentials", {
      username,
      password,
      redirectTo: "/",
    });
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return {
          error: "Неверный логин или пароль",
        };
      }

      return {
        error: "Не удалось войти. Попробуйте ещё раз.",
      };
    }

    // Не перехватываем NEXT_REDIRECT: Next.js использует его
    // для выполнения перенаправления после успешной авторизации.
    throw error;
  }

  return {
    error: null,
  };
}