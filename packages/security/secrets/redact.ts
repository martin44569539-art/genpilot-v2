/** Masks a value for a log line. The last four characters stay, for support. */
export function redactSecret(value: string | null | undefined): string {
  if (!value) return "[unset]";
  const tail = value.slice(-4);
  return `****${tail}`;
}

/** `martin@example.com` becomes `m***@example.com`. */
export function redactEmail(email: string | null | undefined): string {
  if (!email) return "[anonymous]";
  const at = email.indexOf("@");
  if (at <= 0) return "***";
  return `${email.slice(0, 1)}***${email.slice(at)}`;
}

/**
 * Replaces the value of every secret-looking key in a record.
 * A password is hidden completely; a key keeps its last four characters.
 */
export function redactRecord(record: Record<string, unknown>): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (/password/i.test(key)) {
      output[key] = "[hidden]";
      continue;
    }
    if (/secret|token|key/i.test(key)) {
      output[key] = typeof value === "string" ? redactSecret(value) : "[hidden]";
      continue;
    }
    output[key] = value;
  }
  return output;
}
