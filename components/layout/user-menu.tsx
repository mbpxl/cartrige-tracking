"use client";

// components/layout/user-menu.tsx

import { signOut } from "next-auth/react";

import {
  User,
  ChevronDown,
  LogOut,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type UserMenuProps = {
  user: {
    username: string;
    role: "ADMIN" | "VIEWER";
  };
};

/**
 * Выпадающее меню пользователя с отображением роли и выходом из аккаунта.
 */
export function UserMenu({ user }: UserMenuProps) {
  const roleLabel = user.role === "ADMIN" ? "Администратор" : "Просмотр";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            className="gap-2 px-2"
            aria-label="Меню пользователя"
          />
        }
      >
        <User className="size-4 shrink-0" />

        <span className="hidden max-w-36 truncate text-sm sm:inline">
          {user.username}
        </span>

        <ChevronDown className="hidden size-3.5 text-muted-foreground sm:inline" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        {/* Информация о пользователе */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col gap-2">
              <span className="truncate text-sm font-medium">
                {user.username}
              </span>

              <div>
                <Badge variant="secondary" className="text-xs">
                  {roleLabel}
                </Badge>
              </div>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {/* Выход из аккаунта */}
        <DropdownMenuItem
          variant="destructive"
          className="cursor-pointer"
          onClick={() => {
            void signOut({
              redirectTo: "/login",
            });
          }}
        >
          <LogOut className="mr-2 size-4" />
          <span>Выйти</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
