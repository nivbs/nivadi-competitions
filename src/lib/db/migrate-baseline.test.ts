import { describe, expect, it } from "vitest";

import { migrateDatabaseUrl, tagsToStamp } from "./migrate-baseline";

describe("tagsToStamp", () => {
  it("does nothing when the journal already has rows", () => {
    expect(
      tagsToStamp({
        journalEmpty: false,
        hasSessionsAndGames: true,
        hasTimeLoss: false,
      }),
    ).toEqual([]);
  });

  it("does nothing on an empty database so migrations can run from scratch", () => {
    expect(
      tagsToStamp({
        journalEmpty: true,
        hasSessionsAndGames: false,
        hasTimeLoss: false,
      }),
    ).toEqual([]);
  });

  it("stamps 0000-0002 on a push-managed sessions schema", () => {
    expect(
      tagsToStamp({
        journalEmpty: true,
        hasSessionsAndGames: true,
        hasTimeLoss: false,
      }),
    ).toEqual(["0000_init", "0001_colorful_ravenous", "0002_sessions_and_games"]);
  });

  it("also stamps the enum migration when time_loss already exists", () => {
    expect(
      tagsToStamp({
        journalEmpty: true,
        hasSessionsAndGames: true,
        hasTimeLoss: true,
      }),
    ).toEqual([
      "0000_init",
      "0001_colorful_ravenous",
      "0002_sessions_and_games",
      "0003_time_loss_win_type",
    ]);
  });
});

describe("migrateDatabaseUrl", () => {
  it("prefers the unpooled URL", () => {
    expect(
      migrateDatabaseUrl({
        DATABASE_URL_UNPOOLED: " postgres://unpooled ",
        DATABASE_URL: "postgres://pooled",
      }),
    ).toBe("postgres://unpooled");
  });

  it("falls back to the pooled URL", () => {
    expect(migrateDatabaseUrl({ DATABASE_URL: "postgres://pooled" })).toBe(
      "postgres://pooled",
    );
  });
});
