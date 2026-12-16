"use client";

import { Badge, Button, IconButton } from "@genpilot/ui";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { MenuIcon } from "@/components/icons";
import type { ShellUser } from "@/components/shell-user";
import { signOutAction } from "@/features/auth/actions";

const titles: Record<string, string> = {
  "/": "Chat",
  "/datos": "Datos",
  "/settings": "Ajustes",
};

export type AppHeaderProps = {
  navId: string;
  onOpenNav: () => void;
  user: ShellUser;
};

/** Top bar: menu on small screens, page title, account and theme switch. */
export function AppHeader({ navId, onOpenNav, user }: AppHeaderProps) {
  const pathname = usePathname();
  const title = titles[pathname] ?? "GenPilot";

  return (
    <header className="header">
      <div className="header__left">
        <span className="header__menu">
          <IconButton
            label="Abrir menú"
            aria-controls={navId}
            aria-expanded={false}
            onClick={onOpenNav}
          >
            <MenuIcon />
          </IconButton>
        </span>
        <h1 className="header__title">{title}</h1>
        <Badge tone="accent">Vista previa</Badge>
      </div>
      <div className="header__right">
        <span className="header__user" title={user.email}>
          {user.email}
        </span>
        <form className="header__signout" action={signOutAction}>
          <Button type="submit" variant="ghost" size="sm">
            Salir
          </Button>
        </form>
        <ThemeToggle />
      </div>
    </header>
  );
}
