export const BASELINE_TAGS = [
  "0000_init",
  "0001_colorful_ravenous",
  "0002_sessions_and_games",
] as const;

export const TIME_LOSS_ADD_TAG = "0003_time_loss_win_type";

export type BaselineInput = {
  journalEmpty: boolean;
  hasSessionsAndGames: boolean;
  hasTimeLoss: boolean;
};

/**
 * Production was evolved with `db:push`, so an existing sessions/games schema
 * has no Drizzle journal. Stamp already-applied files instead of re-running
 * `0000` (which would recreate the old `matches` objects).
 */
export function tagsToStamp(input: BaselineInput): string[] {
  if (!input.journalEmpty || !input.hasSessionsAndGames) return [];
  const tags: string[] = [...BASELINE_TAGS];
  if (input.hasTimeLoss) tags.push(TIME_LOSS_ADD_TAG);
  return tags;
}

export function migrateDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const unpooled = env.DATABASE_URL_UNPOOLED?.trim();
  if (unpooled) return unpooled;
  const pooled = env.DATABASE_URL?.trim();
  return pooled || undefined;
}
