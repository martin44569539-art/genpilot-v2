"use client";

import { Avatar, Badge, IconButton, Logo } from "@genpilot/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChatIcon,
  CloseIcon,
  FolderIcon,
  HomeIcon,
  LibraryIcon,
  PlusIcon,
  SettingsIcon,
  WorkspaceIcon,
} from "@/components/icons";
import { roleLabel, type ShellUser } from "@/components/shell-user";

type NavItem = {
  href: string;
  label: string;
  icon: typeof ChatIcon;
};

const navItems: NavItem[] = [
  { href: "/", label: "Inicio", icon: HomeIcon },
  { href: "/proyectos", label: "Proyectos", icon: FolderIcon },
  { href: "/biblioteca", label: "Biblioteca", icon: LibraryIcon },
  { href: "/espacio", label: "Espacio", icon: WorkspaceIcon },
  { href: "/chat", label: "Chat", icon: ChatIcon },
  { href: "/settings", label: "Ajustes", icon: SettingsIcon },
];

export type SidebarProject = { id: string; name: string };

export type AppSidebarProps = {
  id: string;
  open: boolean;
  onClose: () => void;
  user: ShellUser;
  projects: readonly SidebarProject[];
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Navigation panel. Fixed on desktop, a drawer on small screens. */
export function AppSidebar({ id, open, onClose, user, projects }: AppSidebarProps) {
  const pathname = usePathname();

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

      <Link href="/proyectos#nuevo" className="sidebar__new" onClick={onClose}>
        <PlusIcon />
        <span>Nuevo proyecto</span>
      </Link>

      <nav className="sidebar__nav" aria-label="Principal">
        {navItems.map((item) => {
          const active = isActive(pathname, item.href);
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
        <p className="sidebar__label">Proyectos</p>
        {projects.length === 0 ? (
          <p className="sidebar__empty">Todavía no hay proyectos.</p>
        ) : (
          <ul className="sidebar__list">
            {projects.map((project) => {
              const href = `/proyectos/${project.id}`;
              const active = pathname === href;
              return (
                <li key={project.id}>
                  <Link
                    href={href}
                    className={
                      active ? "sidebar__project sidebar__project--active" : "sidebar__project"
                    }
                    aria-current={active ? "page" : undefined}
                    onClick={onClose}
                  >
                    {project.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="sidebar__footer">
        <Avatar name={user.email} />
        <div className="sidebar__user">
          <span className="sidebar__user-name" title={user.email}>
            {user.email}
          </span>
          <span className="sidebar__user-plan">{roleLabel(user.role)}</span>
        </div>
        <Badge>Sesión</Badge>
      </div>
    </aside>
  );
}
