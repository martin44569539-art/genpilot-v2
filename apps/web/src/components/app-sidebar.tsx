"use client";

import { Avatar, Badge, IconButton, Logo, useToast } from "@genpilot/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatIcon, CloseIcon, PlusIcon, SettingsIcon } from "@/components/icons";

type NavItem = {
  href: string;
  label: string;
  icon: typeof ChatIcon;
};

const navItems: NavItem[] = [
  { href: "/", label: "Chats", icon: ChatIcon },
  { href: "/settings", label: "Ajustes", icon: SettingsIcon },
];

const recentChats = [
  "Landing para estudio de diseño",
  "Esquema de base de datos",
  "Ideas para el onboarding",
];

export type AppSidebarProps = {
  id: string;
  open: boolean;
  onClose: () => void;
};

/** Navigation panel. Fixed on desktop, a drawer on small screens. */
export function AppSidebar({ id, open, onClose }: AppSidebarProps) {
  const pathname = usePathname();
  const { show } = useToast();

  return (
    <aside id={id} className={open ? "sidebar sidebar--open" : "sidebar"} aria-label="Navegación">
      <div className="sidebar__top">
        <Link href="/" className="sidebar__brand">
          <Logo />
        </Link>
        <span className="sidebar__close">
          <IconButton label="Cerrar menú" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </span>
      </div>

      <Link href="/" className="sidebar__new" onClick={onClose}>
        <PlusIcon />
        <span>Nuevo chat</span>
      </Link>

      <nav className="sidebar__nav" aria-label="Principal">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={active ? "sidebar__link sidebar__link--active" : "sidebar__link"}
              aria-current={active ? "page" : undefined}
              onClick={onClose}
            >
              <Icon />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar__section">
        <p className="sidebar__label">Recientes</p>
        <ul className="sidebar__list">
          {recentChats.map((name) => (
            <li key={name}>
              <button
                type="button"
                className="sidebar__chat"
                onClick={() => show("Abrir chats reales llega en la fase de datos.", "info")}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="sidebar__footer">
        <Avatar name="Martin Paz" />
        <div className="sidebar__user">
          <span className="sidebar__user-name">Martin Paz</span>
          <span className="sidebar__user-plan">Plan free</span>
        </div>
        <Badge>Demo</Badge>
      </div>
    </aside>
  );
}
