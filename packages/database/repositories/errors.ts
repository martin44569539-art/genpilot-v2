/** Stable error codes for the data layer. Provider messages never leave the adapter. */

export type DatabaseErrorCode =
  "conflict" | "invalid" | "forbidden" | "not_found" | "unavailable" | "unknown";

export type DatabaseError = {
  ok: false;
  error: { code: DatabaseErrorCode; message: string };
};

export type DatabaseOk<T> = { ok: true; data: T };

export type DatabaseResult<T> = DatabaseOk<T> | DatabaseError;

const MESSAGES: Record<DatabaseErrorCode, string> = {
  conflict: "The record already exists or clashes with the current state.",
  invalid: "The record failed a data rule.",
  forbidden: "You are not allowed to change this record.",
  not_found: "The record does not exist or you cannot see it.",
  unavailable: "The database is not available right now.",
  unknown: "The request could not be completed.",
};

export function databaseFailure(code: DatabaseErrorCode): DatabaseError {
  return { ok: false, error: { code, message: MESSAGES[code] } };
}

/**
 * Maps a Postgres SQLSTATE or a PostgREST error code to our own code.
 * The provider text stays out of the result.
 */
export function mapDatabaseErrorCode(code: string | null | undefined): DatabaseErrorCode {
  switch (code) {
    case "23505":
      return "conflict";
    case "23502":
    case "23503":
    case "23514":
    case "22P02":
    case "22001":
    case "PGRST204":
      return "invalid";
    case "42501":
    case "PGRST301":
    case "PGRST302":
      return "forbidden";
    case "PGRST116":
      return "not_found";
    case "08000":
    case "08003":
    case "08006":
    case "57P01":
    case "PGRST000":
    case "PGRST001":
      return "unavailable";
    default:
      return "unknown";
  }
}
