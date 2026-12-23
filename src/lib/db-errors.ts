type PgErrorLike = {
  code?: string;
  cause?: unknown;
  message?: string;
};

function asPgError(error: unknown): PgErrorLike | null {
  if (!error || typeof error !== "object") {
    return null;
  }
  const e = error as PgErrorLike;
  if (typeof e.code === "string") {
    return e;
  }
  if (e.cause) {
    return asPgError(e.cause);
  }
  return null;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return String(error);
}

/** Postgres invalid_text_representation, including unknown enum labels such as `time_loss`. */
export function isInvalidEnumError(error: unknown): boolean {
  const pg = asPgError(error);
  if (pg?.code === "22P02") return true;
  return /invalid input value for enum/i.test(errorMessage(error));
}

/** Postgres undefined_table / undefined_column, invalid enum, and common Neon connection issues. */
export function isDatabaseSetupError(error: unknown): boolean {
  if (isInvalidEnumError(error)) return true;
  const pg = asPgError(error);
  if (!pg?.code) {
    const message = errorMessage(error);
    return (
      (message.includes('relation "') && message.includes("does not exist")) ||
      message.includes("NeonDbError")
    );
  }
  return (
    pg.code === "42P01" ||
    pg.code === "42703" ||
    pg.code === "3D000" ||
    pg.code === "08006" ||
    pg.code === "08001"
  );
}
