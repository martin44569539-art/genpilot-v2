"use client";

import { Button, Field, Input, Modal, Panel, Switch, Textarea, useToast } from "@genpilot/ui";
import { useState } from "react";
import { useTheme } from "@/components/theme-provider";
import { roleLabel, type ShellUser } from "@/components/shell-user";
import { signOutAction } from "@/features/auth/actions";

/** Settings screen. It saves nothing yet: it shows the system at work. */
export function SettingsView({ user }: { user: ShellUser }) {
  const { theme, setTheme } = useTheme();
  const { show } = useToast();
  const [name, setName] = useState("Espacio de Martin");
  const [instructions, setInstructions] = useState(
    "Responde en español, con pasos cortos y ejemplos de código.",
  );
  const [nameError, setNameError] = useState<string>();
  const [notifications, setNotifications] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function save() {
    if (name.trim().length < 3) {
      setNameError("El nombre necesita al menos 3 caracteres.");
      return;
    }
    setNameError(undefined);
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      show("Ajustes guardados en esta vista previa.", "success");
    }, 700);
  }

  return (
    <div className="page">
      <header className="page__header">
        <h2>Preferencias del espacio</h2>
        <p>Estos controles muestran el sistema visual. Todavía no se guardan en un servidor.</p>
      </header>

      <Panel title="Sesión" description="La cuenta que abrió esta sesión.">
        <dl className="account-meta">
          <div className="account-meta__row">
            <dt>Correo</dt>
            <dd>{user.email}</dd>
          </div>
          <div className="account-meta__row">
            <dt>Rol</dt>
            <dd>{roleLabel(user.role)}</dd>
          </div>
          <div className="account-meta__row">
            <dt>Acceso</dt>
            <dd>Solo la lista de operadores</dd>
          </div>
        </dl>
        <form className="form-actions" action={signOutAction}>
          <Button type="submit" variant="secondary">
            Cerrar sesión
          </Button>
        </form>
      </Panel>

      <Panel title="Perfil" description="Cómo se llama tu espacio y cómo responde el asistente.">
        <div className="form-stack">
          <Field id="workspace-name" label="Nombre del espacio" error={nameError}>
            <Input
              id="workspace-name"
              value={name}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "workspace-name-error" : undefined}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>

          <Field
            id="instructions"
            label="Instrucciones del sistema"
            hint="Se aplican a cada conversación de este espacio."
          >
            <Textarea
              id="instructions"
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
            />
          </Field>

          <div className="form-actions">
            <Button variant="secondary">Cancelar</Button>
            <Button onClick={save} loading={saving}>
              Guardar cambios
            </Button>
          </div>
        </div>
      </Panel>

      <Panel title="Apariencia y avisos">
        <div className="form-stack">
          <Switch
            id="dark-theme"
            label="Tema oscuro"
            description="Cambia entre el tema claro y el oscuro."
            checked={theme === "dark"}
            onChange={(checked) => setTheme(checked ? "dark" : "light")}
          />
          <Switch
            id="notifications"
            label="Notificaciones"
            description="Avisar cuando una generación termina."
            checked={notifications}
            onChange={setNotifications}
          />
        </div>
      </Panel>

      <Panel
        title="Zona de riesgo"
        description="Las acciones de esta sección no se pueden deshacer."
      >
        <div className="danger-zone">
          <p className="danger-zone__text">Borrar el espacio elimina sus chats y proyectos.</p>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Borrar espacio
          </Button>
        </div>
      </Panel>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="¿Borrar el espacio?"
        description="Se perderían 3 chats de ejemplo. Esta es una vista previa: no se borra nada."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmOpen(false);
                show("El espacio no se borró: es una vista previa.", "info");
              }}
            >
              Sí, borrar
            </Button>
          </>
        }
      />
    </div>
  );
}
