import { redactEmail } from "../secrets/redact";

export const AUDIT_ACTIONS = [
  "auth.sign_in",
  "auth.sign_in_failed",
  "auth.sign_out",
  "auth.password_reset_requested",
  "auth.password_updated",
  "access.denied",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export type AuditOutcome = "success" | "failure";

export type AuditEvent = {
  action: AuditAction;
  outcome: AuditOutcome;
  at: string;
  actorId: string | null;
  /** Never the full address. */
  actorEmail: string | null;
  reason: string | null;
  requestId: string | null;
};

export type AuditInput = {
  action: AuditAction;
  outcome: AuditOutcome;
  actorId?: string | null;
  actorEmail?: string | null;
  reason?: string | null;
  requestId?: string | null;
};

export type AuditSink = { write(event: AuditEvent): void | Promise<void> };

export type AuditRecorder = {
  record(input: AuditInput): Promise<void>;
  events(): readonly AuditEvent[];
};

export function createAuditEvent(input: AuditInput, now: Date = new Date()): AuditEvent {
  return {
    action: input.action,
    outcome: input.outcome,
    at: now.toISOString(),
    actorId: input.actorId ?? null,
    actorEmail: input.actorEmail ? redactEmail(input.actorEmail) : null,
    reason: input.reason ?? null,
    requestId: input.requestId ?? null,
  };
}

/**
 * Records what happened to the account. A sink that throws must not break the
 * request, so the error is swallowed on purpose. The event stays in memory.
 */
export function createAuditRecorder(sink?: AuditSink): AuditRecorder {
  const events: AuditEvent[] = [];
  return {
    async record(input: AuditInput): Promise<void> {
      const event = createAuditEvent(input);
      events.push(event);
      try {
        await sink?.write(event);
      } catch {
        // An audit failure must not break the request.
      }
    },
    events(): readonly AuditEvent[] {
      return [...events];
    },
  };
}
