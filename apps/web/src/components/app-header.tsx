"use client";

import { Badge, IconButton } from "@genpilot/ui";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { MenuIcon } from "@/components/icons";

const titles: Record<string, string> = {
  "/": "Chat",
  "/settings": "Ajustes",
};

export type AppHeaderProps = {
  navId: string;
  onOpenNav: () => void;
};

/** Top bar: menu on small screens, page title, theme switch. */
export function AppHeader({ navId, onOpenNav }: AppHeaderProps) {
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
        <ThemeToggle />
      </div>
    </header>
  );
}
