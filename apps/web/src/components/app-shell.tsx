"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { AppSidebar, type SidebarProject } from "@/components/app-sidebar";
import type { ShellUser } from "@/components/shell-user";

const NAV_ID = "app-navigation";

/** Frame of the product: sidebar, header and the main panel. */
export function AppShell({
  children,
  user,
  projects,
}: {
  children: ReactNode;
  user: ShellUser;
  projects: readonly SidebarProject[];
}) {
  const [navOpen, setNavOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!navOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navOpen]);

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Ir al contenido
      </a>

      <AppSidebar
        id={NAV_ID}
        open={navOpen}
        onClose={() => setNavOpen(false)}
        user={user}
        projects={projects}
      />

      {navOpen ? (
        <button
          type="button"
          className="app__scrim"
          aria-label="Cerrar menú"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <div className="app__body">
        <AppHeader navId={NAV_ID} onOpenNav={() => setNavOpen(true)} user={user} />
        <main id="main" className="app__main">
          {children}
        </main>
      </div>
    </div>
  );
}
