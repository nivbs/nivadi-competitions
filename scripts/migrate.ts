import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { neon } from "@neondatabase/serverless";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";

import {
  migrateDatabaseUrl,
  tagsToStamp,
} from "../src/lib/db/migrate-baseline";

config();
config({ path: ".env.local", override: true });

const MIGRATIONS_FOLDER = path.resolve("drizzle");

type JournalFile = {
  entries: { tag: string; when: number }[];
};

function hashMigration(tag: string): string {
  const query = readFileSync(path.join(MIGRATIONS_FOLDER, `${tag}.sql`)).toString();
  return createHash("sha256").update(query).digest("hex");
}

async function main() {
  const url = migrateDatabaseUrl();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local or the Vercel environment.",
    );
  }

  const sql = neon(url);
  const db = drizzle(sql);

  await sql`CREATE SCHEMA IF NOT EXISTS drizzle`;
  await sql`
    CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
      id SERIAL PRIMARY KEY,
      hash text NOT NULL,
      created_at bigint
    )
  `;

  const journalRows = await sql`SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations`;
  const journalEmpty = Number(journalRows[0]?.n ?? 0) === 0;

  const tableRows = await sql`
    SELECT
      to_regclass('public.games') IS NOT NULL AS games,
      to_regclass('public.sessions') IS NOT NULL AS sessions
  `;
  const hasSessionsAndGames = Boolean(tableRows[0]?.games && tableRows[0]?.sessions);

  const enumRows = await sql`
    SELECT e.enumlabel
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'win_type'
  `;
  const hasTimeLoss = enumRows.some((row) => row.enumlabel === "time_loss");

  const stamp = tagsToStamp({ journalEmpty, hasSessionsAndGames, hasTimeLoss });
  if (stamp.length > 0) {
    const journal = JSON.parse(
      readFileSync(path.join(MIGRATIONS_FOLDER, "meta/_journal.json"), "utf8"),
    ) as JournalFile;
    const byTag = new Map(journal.entries.map((entry) => [entry.tag, entry]));
    for (const tag of stamp) {
      const entry = byTag.get(tag);
      if (!entry) throw new Error(`Journal is missing ${tag}`);
      const hash = hashMigration(tag);
      await sql`
        INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
        VALUES (${hash}, ${entry.when})
      `;
      console.log(`Baselined ${tag}`);
    }
  }

  const pending = readMigrationFiles({ migrationsFolder: MIGRATIONS_FOLDER });
  console.log(`Applying pending migrations from ${pending.length} journal files`);
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  console.log("Migrations complete");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
