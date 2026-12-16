import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ToastProvider } from "@genpilot/ui";
import { ThemeProvider } from "@/components/theme-provider";
import "@genpilot/ui/theme.css";
import "@genpilot/ui/styles.css";
import "@/styles/globals.css";
import "@/styles/session.css";
import "@/styles/workspace.css";

const themeScript = `(function(){try{var stored=localStorage.getItem("genpilot.theme");var dark=window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.setAttribute("data-theme",stored==="light"||stored==="dark"?stored:(dark?"dark":"light"));}catch(error){}})();`;

export const metadata: Metadata = {
  title: { default: "GenPilot", template: "%s · GenPilot" },
  description: "GenPilot convierte una idea en un proyecto listo para construir.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b11" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
