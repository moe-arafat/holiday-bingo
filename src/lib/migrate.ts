import { getDb, isDuplicateSchemaError, withReadRetry } from "./db";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS cards (
    user_id TEXT PRIMARY KEY,
    shuffled BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS goals (
    user_id TEXT NOT NULL REFERENCES cards (user_id) ON DELETE CASCADE,
    ordinal INTEGER NOT NULL CHECK (ordinal >= 0 AND ordinal < 16),
    position INTEGER CHECK (position IS NULL OR (position >= 0 AND position < 16)),
    text TEXT NOT NULL CHECK (char_length(text) <= 80),
    done BOOLEAN NOT NULL DEFAULT FALSE,
    in_progress BOOLEAN NOT NULL DEFAULT FALSE,
    done_at TIMESTAMPTZ,
    PRIMARY KEY (user_id, ordinal),
    CHECK (
      (done = TRUE AND done_at IS NOT NULL)
      OR (done = FALSE AND done_at IS NULL)
    ),
    CHECK (NOT (done AND in_progress))
  )`,
  `ALTER TABLE goals
    ADD COLUMN IF NOT EXISTS in_progress BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE goals
    ADD CONSTRAINT goals_not_done_and_in_progress
    CHECK (NOT (done AND in_progress))`,
  `CREATE UNIQUE INDEX IF NOT EXISTS goals_user_position_unique
    ON goals (user_id, position)
    WHERE position IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ip TEXT NOT NULL,
    username TEXT NOT NULL,
    success BOOLEAN NOT NULL,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS login_attempts_ip_idx
    ON login_attempts (ip, attempted_at)
    WHERE success = FALSE`,
  `CREATE INDEX IF NOT EXISTS login_attempts_username_idx
    ON login_attempts (username, attempted_at)
    WHERE success = FALSE`,
  `CREATE TABLE IF NOT EXISTS cheers (
    from_user TEXT NOT NULL,
    to_user TEXT NOT NULL,
    ordinal INTEGER NOT NULL,
    emoji TEXT NOT NULL CHECK (char_length(emoji) <= 8),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (from_user, to_user, ordinal),
    FOREIGN KEY (to_user, ordinal) REFERENCES goals (user_id, ordinal) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `INSERT INTO cards (user_id)
    VALUES ('moe'), ('hyeiin')
    ON CONFLICT (user_id) DO NOTHING`,
];

let pending: Promise<void> | null = null;

export function ensureMigrated(): Promise<void> {
  pending ??= runMigration().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

/**
 * One read that says whether every table, index, constraint and player row
 * from STATEMENTS is already in place. Cold starts used to run all of the DDL
 * (including an ALTER TABLE that locks the goals table) on every new server
 * instance; now they only pay for this check.
 */
const SCHEMA_READY = `SELECT
  to_regclass('public.goals_user_position_unique') IS NOT NULL
  AND to_regclass('public.login_attempts_ip_idx') IS NOT NULL
  AND to_regclass('public.login_attempts_username_idx') IS NOT NULL
  AND to_regclass('public.cheers') IS NOT NULL
  AND to_regclass('public.push_subscriptions') IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'goals_not_done_and_in_progress'
  )
  AND (SELECT COUNT(*) FROM cards WHERE user_id IN ('moe', 'hyeiin')) = 2
  AS ready`;

async function schemaReady(): Promise<boolean> {
  const query = getDb();
  try {
    const rows = await withReadRetry(() => query<{ ready: boolean | null }>(SCHEMA_READY));
    return rows[0]?.ready === true;
  } catch {
    // A missing table fails the check; the full migration below creates it.
    return false;
  }
}

export async function runMigration(options: { force?: boolean } = {}): Promise<void> {
  if (!options.force && (await schemaReady())) return;
  const query = getDb();
  for (const statement of STATEMENTS) {
    try {
      await query(statement);
    } catch (error) {
      if (!isDuplicateSchemaError(error)) throw error;
    }
  }
}
