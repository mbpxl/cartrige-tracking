// types/next-auth.d.ts

import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/app/generated/prisma/enums";

/**
 * Расширение стандартных типов Auth.js.
 * Роль пользователя использует enum непосредственно из Prisma.
 */
declare module "next-auth" {
  interface User {
    id: string;
    username: string;
    role: UserRole;
  }

  interface Session {
    user: {
      id: string;
      username: string;
      role: UserRole;
    } & DefaultSession["user"];
  }
}

/**
 * Дополнительные поля JWT-токена.
 */
declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    username: string;
    role: UserRole;
  }
}