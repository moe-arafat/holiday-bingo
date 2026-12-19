import { getDb, isDuplicateSchemaError } from "./db";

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

export async function runMigration(): Promise<void> {
  const query = getDb();
  for (const statement of STATEMENTS) {
    try {
      await query(statement);
    } catch (error) {
      if (!isDuplicateSchemaError(error)) throw error;
    }
  }
}
