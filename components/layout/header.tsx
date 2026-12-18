"use client";

// components/layout/header.tsx

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Menu,
  Printer,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";

import {
  NAV_ITEMS,
  type NavItem,
} from "@/components/layout/sidebar";

type HeaderProps = {
  user: {
    username: string;
    role: "ADMIN" | "VIEWER";
  };
};

/**
 * Проверяет, является ли пункт навигации активным.
 */
function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Определяет заголовок текущей страницы по URL.
 */
function getPageTitle(pathname: string): string {
  if (pathname === "/") {
    return "Дашборд";
  }

  if (pathname === "/transfers") {
    return "Акты";
  }

  if (pathname === "/transfers/new") {
    return "Новый акт";
  }

  if (pathname.startsWith("/transfers/")) {
    return "Акт";
  }

  const activeItem = NAV_ITEMS.find(
    (item) =>
      item.href !== "/" && isActivePath(pathname, item.href),
  );

  return activeItem?.label ?? "Toner Tracking";
}

/**
 * Рендерит ссылку мобильной навигации.
 * При выборе пункта закрывает боковую панель.
 */
function MobileNavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  const isActive = isActivePath(pathname, item.href);

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        isActive
          ? "bg-zinc-100 text-foreground dark:bg-zinc-800"
          : "text-muted-foreground hover:bg-zinc-100 hover:text-foreground dark:hover:bg-zinc-800/60",
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span>{item.label}</span>
    </Link>
  );
}

/**
 * Верхняя панель приложения с заголовком страницы,
 * переключением темы, меню пользователя и мобильной навигацией.
 */
export function Header({ user }: HeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const pageTitle = getPageTitle(pathname);

  return (
    <header className="print:hidden sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-zinc-200 bg-white/80 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80 md:px-6">
      {/* Мобильная навигация */}
      <Sheet open={open} onOpenChange={setOpen}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="shrink-0 md:hidden"
          aria-label="Открыть меню навигации"
          onClick={() => setOpen(true)}
        >
          <Menu className="size-5" />
        </Button>

        <SheetContent
          side="left"
          className="flex w-72 flex-col p-0"
        >
          <SheetHeader className="flex h-16 shrink-0 flex-row items-center gap-3 space-y-0 border-b border-zinc-200 px-5 py-0 text-left dark:border-zinc-800">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
              <Printer className="size-5" />
            </div>

            <div className="min-w-0">
              <SheetTitle className="text-sm font-semibold">
                Toner Tracking
              </SheetTitle>

              <p className="text-xs text-muted-foreground">
                Учёт картриджей
              </p>
            </div>
          </SheetHeader>

          <nav className="flex-1 space-y-1 p-3">
            {NAV_ITEMS.map((item) => (
              <MobileNavLink
                key={item.href}
                item={item}
                pathname={pathname}
                onNavigate={() => setOpen(false)}
              />
            ))}
          </nav>

          <div className="border-t border-zinc-200 px-3 py-3 dark:border-zinc-800">
            <p className="text-xs text-muted-foreground">
              Toner Tracking · v0.1.0
            </p>
          </div>
        </SheetContent>
      </Sheet>

      {/* Заголовок текущей страницы */}
      <h1 className="min-w-0 truncate text-base font-semibold">
        {pageTitle}
      </h1>

      {/* Действия пользователя */}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <ThemeToggle />
        <UserMenu user={user} />
      </div>
    </header>
  );
}