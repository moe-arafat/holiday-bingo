import "server-only";
import { compare, hash } from "bcryptjs";
import { GameError } from "./errors";
import { ensureMigrated } from "./migrate";
import { isPlayerId, type PlayerId } from "./players";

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
}): Promise<{ userId: PlayerId }> {
  await ensureMigrated();
  const trimmed = input.username.trim().toLowerCase();
  const player = trimmed.length > 0 && trimmed.length <= 32 && isPlayerId(trimmed)
    ? trimmed
    : null;

  const passwordOk =
    input.password.length > 0 && input.password.length <= 200;
  const hashForPlayer = player ? passwordHash(player) : null;
  if (player && !hashForPlayer) {
    throw new GameError("This game is not configured yet.", 500);
  }

  const matches =
    passwordOk &&
    (await compare(input.password, hashForPlayer ?? (await dummy())));

  if (!player || !matches) {
    throw new GameError("Wrong username or password.", 401);
  }
  return { userId: player };
}
