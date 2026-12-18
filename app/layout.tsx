// app/layout.tsx

import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";

import "@/app/globals.css";

import { ThemeProvider } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

/**
 * Метаданные приложения для браузера.
 */
export const metadata: Metadata = {
  title: "Toner Tracking",
  description: "Учёт картриджей и комплектующих МФУ",
};

/**
 * Корневой layout приложения.
 * Подключает глобальные стили, шрифт, тему и уведомления.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className={`${inter.className} antialiased`}>
        <ThemeProvider>
          {children}

          <Toaster
            richColors
            position="top-right"
          />
        </ThemeProvider>
      </body>
    </html>
  );
}