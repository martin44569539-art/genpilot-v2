"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { cn } from "@genpilot/shared";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
};

/**
 * Accessible dialog on top of the native <dialog> element: focus is trapped,
 * Escape closes it, and the page behind is inert.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = "gp-modal-title";
  const descriptionId = description ? "gp-modal-description" : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={cn("gp-modal", className)}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="gp-modal__header">
        <div>
          <h2 className="gp-modal__title" id={titleId}>
            {title}
          </h2>
          {description ? (
            <p className="gp-modal__description" id={descriptionId}>
              {description}
            </p>
          ) : null}
        </div>
        <button type="button" className="gp-icon-button" aria-label="Cerrar" onClick={onClose}>
          ×
        </button>
      </div>
      {children ? <div className="gp-modal__body">{children}</div> : null}
      {footer ? <div className="gp-modal__footer">{footer}</div> : null}
    </dialog>
  );
}
