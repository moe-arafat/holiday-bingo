import "server-only";
import { compare, hash } from "bcryptjs";
import { getDb, type DbQuery } from "./db";
import { GameError } from "./errors";
import { ensureMigrated } from "./migrate";
import { isPlayerId, type PlayerId } from "./players";

const MAX_FAILURES = 5;

let dummyHash: Promise<string> | null = null;

function passwordHash(userId: PlayerId): string | null {
  const value =
    userId === "moe"
      ? process.env.MOE_PASSWORD_HASH
      : process.env.HYEIIN_PASSWORD_HASH;
  if (!value || !value.startsWith("$2")) {
    console.error(
      `Password hash for ${userId} is missing or was truncated. In a .env file, escape each $ as \\$.`,
    );
    return null;
  }
  return value;
}

function dummy(): Promise<string> {
  dummyHash ??= hash("not-a-real-password", 12);
  return dummyHash;
}

export async function attemptLogin(input: {
  username: string;
  password: string;
  ip: string;
}): Promise<{ userId: PlayerId }> {
  await ensureMigrated();
  const query = getDb();
  const trimmed = input.username.trim().toLowerCase();
  const username = trimmed.slice(0, 32) || "-";
  const player = trimmed.length > 0 && trimmed.length <= 32 && isPlayerId(trimmed)
    ? trimmed
    : null;

  await query(
    `DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL '2 days'`,
  );

  if (await isLimited(query, input.ip, username)) {
    throw new GameError(
      "Too many tries. Wait 15 minutes and try again.",
      429,
    );
  }

  const passwordOk =
    input.password.length > 0 && input.password.length <= 200;
  const hashForPlayer = player ? passwordHash(player) : null;
  if (player && !hashForPlayer) {
    throw new GameError("This game is not configured yet.", 500);
  }

  const matches =
    passwordOk &&
    (await compare(input.password, hashForPlayer ?? (await dummy())));
  const success = player !== null && matches;
  await query(
    `INSERT INTO login_attempts (ip, username, success) VALUES ($1, $2, $3)`,
    [input.ip, username, success],
  );

  if (!player || !matches) {
    throw new GameError("Wrong username or password.", 401);
  }
  return { userId: player };
}

async function isLimited(
  query: DbQuery,
  ip: string,
  username: string,
): Promise<boolean> {
  const rows = await query<{ ip_fails: number; user_fails: number }>(
    `SELECT
       COUNT(*) FILTER (WHERE ip = $1)::int AS ip_fails,
       COUNT(*) FILTER (WHERE username = $2)::int AS user_fails
     FROM login_attempts
     WHERE success = FALSE
       AND attempted_at > NOW() - INTERVAL '15 minutes'
       AND (ip = $1 OR username = $2)`,
    [ip, username],
  );
  const row = rows[0];
  return asInt(row?.ip_fails) >= MAX_FAILURES || asInt(row?.user_fails) >= MAX_FAILURES;
}

function asInt(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return 0;
}
