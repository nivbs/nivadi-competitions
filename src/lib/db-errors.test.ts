import { describe, expect, it } from "vitest";

import { isDatabaseSetupError, isInvalidEnumError } from "./db-errors";

describe("isInvalidEnumError", () => {
  it("detects Postgres 22P02 on the error itself", () => {
    expect(isInvalidEnumError({ code: "22P02", message: "invalid input value for enum win_type" })).toBe(
      true,
    );
  });

  it("walks a Drizzle-style cause chain", () => {
    const error = new Error("Failed query");
    (error as Error & { cause: unknown }).cause = {
      name: "NeonDbError",
      code: "22P02",
      message: 'invalid input value for enum win_type: "time_loss"',
    };
    expect(isInvalidEnumError(error)).toBe(true);
  });

  it("ignores unrelated database errors", () => {
    expect(isInvalidEnumError({ code: "23505", message: "duplicate key" })).toBe(false);
  });
});

describe("isDatabaseSetupError", () => {
  it("treats a missing time_loss enum as a setup error", () => {
    expect(
      isDatabaseSetupError({
        code: "22P02",
        message: 'invalid input value for enum win_type: "time_loss"',
      }),
    ).toBe(true);
  });

  it("still treats a missing table as a setup error", () => {
    expect(isDatabaseSetupError({ code: "42P01" })).toBe(true);
  });
});
