// auth.ts

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

import { authConfig } from "./auth.config";

/**
 * Схема проверки учетных данных пользователя.
 * Пароль не обрезается через trim(), чтобы не изменять введенное значение.
 */
const credentialsSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

/**
 * Полная конфигурация Auth.js с авторизацией по логину и паролю.
 *
 * Prisma и bcryptjs используются только здесь, а middleware
 * получает отдельную Edge-совместимую конфигурацию из auth.config.ts.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,

  providers: [
    Credentials({
      credentials: {
        username: {
          label: "Логин",
          type: "text",
        },
        password: {
          label: "Пароль",
          type: "password",
        },
      },

      /**
       * Проверяет учетные данные и возвращает пользователя
       * для создания JWT-сессии.
       */
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const { username, password } = parsed.data;

        try {
          const user = await prisma.user.findUnique({
            where: {
              username,
            },
            select: {
              id: true,
              username: true,
              passwordHash: true,
              role: true,
            },
          });

          if (!user) {
            return null;
          }

          const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash,
          );

          if (!passwordMatches) {
            return null;
          }

          return {
            id: user.id,
            username: user.username,
            role: user.role,
          };
        } catch (error: unknown) {
          // Не выводим логин или пароль пользователя в журнал.
          console.error("Ошибка при авторизации пользователя:", error);

          return null;
        }
      },
    }),
  ],
});