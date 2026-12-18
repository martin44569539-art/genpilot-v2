"use client";

import { Badge, Button, IconButton } from "@genpilot/ui";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { MenuIcon } from "@/components/icons";
import type { ShellUser } from "@/components/shell-user";
import { signOutAction } from "@/features/auth/actions";

const titles: ReadonlyArray<{ prefix: string; title: string }> = [
  { prefix: "/proyectos", title: "Proyectos" },
  { prefix: "/biblioteca", title: "Biblioteca" },
  { prefix: "/espacio", title: "Espacio" },
  { prefix: "/chat", title: "Chat" },
  { prefix: "/datos", title: "Datos" },
  { prefix: "/settings", title: "Ajustes" },
];

function titleFor(pathname: string): string {
  if (pathname === "/") return "Inicio";
  const match = titles.find(
    (entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`),
  );
  return match ? match.title : "GenPilot";
}

export type AppHeaderProps = {
  navId: string;
  onOpenNav: () => void;
  user: ShellUser;
};

/** Top bar: menu on small screens, page title, account and theme switch. */
export function AppHeader({ navId, onOpenNav, user }: AppHeaderProps) {
  const pathname = usePathname();
  const title = titleFor(pathname);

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
        <Badge tone="accent">Fase 9</Badge>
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
