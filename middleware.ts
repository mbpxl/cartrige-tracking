// middleware.ts

import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import { authConfig } from "./auth.config";

/**
 * Middleware использует отдельный экземпляр Auth.js
 * с Edge-safe конфигурацией. Prisma и bcryptjs здесь не импортируются.
 */
const { auth: authMiddleware } = NextAuth(authConfig);

/**
 * Защищает маршруты приложения с помощью JWT-сессии.
 *
 * Неавторизованные пользователи перенаправляются на /login.
 * Авторизованные пользователи при посещении /login перенаправляются на /.
 */
export default authMiddleware((req) => {
  const { pathname } = req.nextUrl;

  const isLoginPage = pathname === "/login";

  const isAuthApi =
    pathname === "/api/auth" ||
    pathname.startsWith("/api/auth/");

  // API-эндпоинты самого Auth.js доступны без дополнительной проверки.
  if (isAuthApi) {
    return NextResponse.next();
  }

  // Авторизованному пользователю незачем открывать страницу входа.
  if (req.auth && isLoginPage) {
    return NextResponse.redirect(new URL("/", req.nextUrl));
  }

  // Все остальные страницы доступны только авторизованным пользователям.
  if (!req.auth && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  return NextResponse.next();
});

/**
 * Исключает из middleware API авторизации, Next.js-статику
 * и файлы с расширениями.
 */
export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};