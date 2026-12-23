import { getDb } from "@/db";

/** True when Postgres `win_type` includes the time-loss label the app writes. */
export async function winTypeHasTimeLoss(): Promise<boolean> {
  const rows = await getDb().$client`
    SELECT 1 AS ok
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'win_type' AND e.enumlabel = 'time_loss'
    LIMIT 1
  `;
  return rows.length > 0;
}
