// auth.config.ts

import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/app/generated/prisma/enums";

/**
 * Edge-safe конфигурация Auth.js.
 *
 * Отделена от auth.ts, чтобы middleware мог проверять JWT-сессию
 * без импорта Prisma, bcryptjs и других Node.js-зависимостей.
 */
const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/login",
  },

  session: {
    strategy: "jwt",
  },

  trustHost: true,

  // Credentials добавляется отдельно в auth.ts.
  providers: [],

  callbacks: {
    /**
     * Сохраняет идентификатор, логин и роль пользователя в JWT.
     */
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.role = user.role as UserRole;
      }

      return token;
    },

    /**
     * Передаёт данные из JWT в объект сессии.
     */
    session({ session, token }) {
      session.user = {
        ...session.user,
        id: token.id as any,
        username: token.username as any,
        role: token.role as any,
      };

      return session;
    },
  },
};

export { authConfig };
export default authConfig;