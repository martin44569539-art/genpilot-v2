import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@genpilot/ui";
import "@/styles/auth.css";

/** Frame for the access screens: one card, no navigation. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <div className="auth__panel">
        <Link href="/" className="auth__brand" aria-label="GenPilot">
          <Logo />
        </Link>
        <main id="main">{children}</main>
        <p className="auth__footer">
          Acceso privado de operador. Solo las cuentas de la lista autorizada entran.
        </p>
      </div>
    </div>
  );
}
