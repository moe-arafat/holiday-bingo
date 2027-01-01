import "server-only";
import { randomInt } from "node:crypto";
import { getDb, withReadRetry } from "./db";
import { GameError } from "./errors";
import { GOAL_COUNT, parseGoalText } from "./goals";
import { ensureMigrated } from "./migrate";
import { isCheerEmoji } from "./cheers";
import { displayName, otherPlayer, PLAYER_IDS, type PlayerId } from "./players";
import { scoreGoals, shufflePositions } from "./bingo";
import { isSeasonOver, SEASON_ENDS_AT } from "./season";
import { flagsFromStatus, type GoalStatus } from "./status";
import type { CardView, Cheer, GamePayload, Goal } from "./types";

type CardRow = { user_id: string; shuffled: boolean };
type GoalRow = {
  user_id: string;
  ordinal: number | string;
  position: number | string | null;
  text: string;
  done: boolean;
  in_progress: boolean;
  done_at: Date | string | null;
};
type CheerRow = {
  to_user: string;
  position: number | string;
  emoji: string;
  created_at: Date | string;
};
type CountRow = { locked?: number | string | null; saved?: number | string | null; shuffled?: boolean | null };

const ORDINALS = Array.from({ length: GOAL_COUNT }, (_, index) => index);

export async function loadGame(me: PlayerId): Promise<GamePayload> {
  await ensureMigrated();
  const query = getDb();
  const [cardRows, goalRows, cheerRows] = await withReadRetry(() =>
    Promise.all([
      query<CardRow>("SELECT user_id, shuffled FROM cards"),
      query<GoalRow>(
        "SELECT user_id, ordinal, position, text, done, in_progress, done_at FROM goals ORDER BY ordinal",
      ),
      query<CheerRow>(
        `SELECT c.to_user, g.position, c.emoji, c.created_at
         FROM cheers c
         JOIN goals g ON g.user_id = c.to_user AND g.ordinal = c.ordinal
         WHERE g.position IS NOT NULL`,
      ),
    ]),
  );

  const cards = {} as Record<PlayerId, CardView>;
  for (const userId of PLAYER_IDS) {
    const row = cardRows.find((card) => card.user_id === userId);
    const goals = goalRows
      .filter((goal) => goal.user_id === userId)
      .map(toGoal);
    const cheers: Cheer[] = cheerRows
      .filter((cheer) => cheer.to_user === userId)
      .map((cheer) => ({
        position: asInt(cheer.position),
        emoji: cheer.emoji,
        at: asIso(cheer.created_at) ?? new Date(0).toISOString(),
      }));
    cards[userId] = { ...toCard(userId, Boolean(row?.shuffled), goals), cheers };
  }

  return {
    me,
    seasonEndsAt: SEASON_ENDS_AT,
    seasonOver: isSeasonOver(),
    cards,
  };
}

/**
 * `onNews` is called with the player who should hear about this action
 * (a goal finished, a cheer left). The route uses it to send a push.
 */
export async function applyCardAction(
  userId: PlayerId,
  body: unknown,
  onNews?: (to: PlayerId) => void,
): Promise<GamePayload> {
  if (!isRecord(body) || typeof body.action !== "string") {
    throw new GameError("Bad request.", 400);
  }
  switch (body.action) {
    case "cheer":
      return cheerGoal(userId, body.position, body.emoji, onNews);
    case "save":
      return saveDraft(userId, body.texts);
    case "shuffle":
      return shuffleCard(userId, body.texts);
    case "edit":
      return editGoal(userId, body.position, body.text);
    case "toggle":
      return toggleGoal(userId, body.position, onNews);
    case "set":
      return setGoalStatus(userId, body.position, body.status, body.doneAt);
    case "reset":
      return resetCard(userId);
    default:
      throw new GameError("Bad request.", 400);
  }
}

async function saveDraft(userId: PlayerId, value: unknown): Promise<GamePayload> {
  assertSeasonOpen();
  const texts = parseTexts(value, "draft");
  const query = getDb();
  const rows = await query<CountRow>(
    `WITH upserted AS (
       INSERT INTO goals (user_id, ordinal, text)
       SELECT $1, t.ordinal, t.text
       FROM unnest($2::int[], $3::text[]) AS t(ordinal, text)
       WHERE EXISTS (
         SELECT 1 FROM cards c WHERE c.user_id = $1 AND c.shuffled = FALSE
       )
       ON CONFLICT (user_id, ordinal)
       DO UPDATE SET text = EXCLUDED.text
       RETURNING 1
     )
     SELECT
       (SELECT shuffled FROM cards WHERE user_id = $1) AS shuffled,
       (SELECT COUNT(*)::int FROM upserted) AS saved`,
    [userId, ORDINALS, texts],
  );
  assertWrite(rows, "Your card is already shuffled.");
  return loadGame(userId);
}

async function shuffleCard(userId: PlayerId, value: unknown): Promise<GamePayload> {
  assertSeasonOpen();
  const texts = parseTexts(value, "final");
  const positions = shufflePositions(
    () => randomInt(0, 0x1_0000_0000) / 0x1_0000_0000,
  );
  const query = getDb();
  const rows = await query<CountRow>(
    `WITH locked AS (
       UPDATE cards
       SET shuffled = TRUE, updated_at = NOW()
       WHERE user_id = $1 AND shuffled = FALSE
       RETURNING user_id
     ),
     upserted AS (
       INSERT INTO goals (user_id, ordinal, position, text, done, in_progress, done_at)
       SELECT $1, t.ordinal, t.position, t.text, FALSE, FALSE, NULL
       FROM unnest($2::int[], $3::int[], $4::text[]) AS t(ordinal, position, text)
       WHERE EXISTS (SELECT 1 FROM locked)
       ON CONFLICT (user_id, ordinal)
       DO UPDATE SET
         text = EXCLUDED.text,
         position = EXCLUDED.position,
         done = FALSE,
         in_progress = FALSE,
         done_at = NULL
       RETURNING 1
     )
     SELECT
       (SELECT COUNT(*)::int FROM locked) AS locked,
       (SELECT COUNT(*)::int FROM upserted) AS saved`,
    [userId, ORDINALS, positions, texts],
  );
  const locked = asInt(rows[0]?.locked);
  const saved = asInt(rows[0]?.saved);
  if (locked !== 1) {
    throw new GameError("Your card is already shuffled.", 409);
  }
  if (saved !== GOAL_COUNT) {
    throw new GameError("Could not place the goals on the card.", 500);
  }
  return loadGame(userId);
}

async function editGoal(
  userId: PlayerId,
  positionValue: unknown,
  textValue: unknown,
): Promise<GamePayload> {
  assertSeasonOpen();
  const position = parsePosition(positionValue);
  const parsed = parseGoalText(textValue);
  if (!parsed.ok) throw new GameError(parsed.error, 400);
  if (!parsed.text) throw new GameError("A goal cannot be empty.", 400);
  const query = getDb();
  const rows = await query(
    `UPDATE goals
     SET text = $3
     WHERE user_id = $1 AND position = $2
     RETURNING ordinal`,
    [userId, position, parsed.text],
  );
  if (rows.length === 0) {
    throw new GameError("That square is not on your shuffled card.", 409);
  }
  return loadGame(userId);
}

async function toggleGoal(
  userId: PlayerId,
  positionValue: unknown,
  onNews?: (to: PlayerId) => void,
): Promise<GamePayload> {
  assertSeasonOpen();
  const position = parsePosition(positionValue);
  const query = getDb();
  const rows = await query(
    `UPDATE goals
     SET
       done = (in_progress AND NOT done),
       in_progress = (NOT done AND NOT in_progress),
       done_at = CASE
         WHEN in_progress AND NOT done THEN NOW()
         ELSE NULL
       END
     WHERE user_id = $1 AND position = $2
     RETURNING ordinal, done`,
    [userId, position],
  );
  if (rows.length === 0) {
    throw new GameError("That square is not on your shuffled card.", 409);
  }
  if (rows[0]?.done === true) onNews?.(otherPlayer(userId));
  return loadGame(userId);
}

/**
 * Leave, change or clear a cheer on one of the other player's squares.
 * An emoji of null clears it.
 */
async function cheerGoal(
  userId: PlayerId,
  positionValue: unknown,
  emojiValue: unknown,
  onNews?: (to: PlayerId) => void,
): Promise<GamePayload> {
  assertSeasonOpen();
  const position = parsePosition(positionValue);
  const friend = otherPlayer(userId);
  const query = getDb();
  if (emojiValue === null) {
    await query(
      `DELETE FROM cheers c USING goals g
       WHERE c.from_user = $1 AND c.to_user = $2
         AND g.user_id = c.to_user AND g.ordinal = c.ordinal AND g.position = $3`,
      [userId, friend, position],
    );
    return loadGame(userId);
  }
  if (!isCheerEmoji(emojiValue)) throw new GameError("Bad request.", 400);
  const rows = await query(
    `INSERT INTO cheers (from_user, to_user, ordinal, emoji)
     SELECT $1, $2, g.ordinal, $4
     FROM goals g
     WHERE g.user_id = $2 AND g.position = $3
     ON CONFLICT (from_user, to_user, ordinal)
     DO UPDATE SET emoji = EXCLUDED.emoji, created_at = NOW()
     RETURNING ordinal`,
    [userId, friend, position, emojiValue],
  );
  if (rows.length === 0) {
    throw new GameError("That square is not on their card yet.", 409);
  }
  onNews?.(friend);
  return loadGame(userId);
}

/**
 * Put one square back to an exact state. Undo uses this after a tap, so a
 * square that was done gets its original finish time back.
 */
async function setGoalStatus(
  userId: PlayerId,
  positionValue: unknown,
  statusValue: unknown,
  doneAtValue: unknown,
): Promise<GamePayload> {
  assertSeasonOpen();
  const position = parsePosition(positionValue);
  const status = parseStatus(statusValue);
  const doneAt = status === "done" ? parseDoneAt(doneAtValue) : null;
  const flags = flagsFromStatus(status);
  const query = getDb();
  const rows = await query(
    `UPDATE goals
     SET
       done = $3,
       in_progress = $4,
       done_at = CASE WHEN $3 THEN COALESCE($5::timestamptz, NOW()) ELSE NULL END
     WHERE user_id = $1 AND position = $2
     RETURNING ordinal`,
    [userId, position, flags.done, flags.inProgress, doneAt],
  );
  if (rows.length === 0) {
    throw new GameError("That square is not on your shuffled card.", 409);
  }
  return loadGame(userId);
}

function parseStatus(value: unknown): GoalStatus {
  if (value === "unmarked" || value === "in_progress" || value === "done") {
    return value;
  }
  throw new GameError("Bad request.", 400);
}

const EARLIEST_DONE_AT = Date.parse("2026-01-01T00:00:00.000Z");

function parseDoneAt(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") throw new GameError("Bad request.", 400);
  const time = Date.parse(value);
  if (
    Number.isNaN(time) ||
    time < EARLIEST_DONE_AT ||
    time > Date.now() + 60_000
  ) {
    throw new GameError("Bad request.", 400);
  }
  return new Date(time).toISOString();
}

async function resetCard(userId: PlayerId): Promise<GamePayload> {
  assertSeasonOpen();
  const query = getDb();
  await query(
    `WITH deleted AS (
       DELETE FROM goals WHERE user_id = $1 RETURNING 1
     )
     UPDATE cards
     SET shuffled = FALSE, updated_at = NOW()
     WHERE user_id = $1`,
    [userId],
  );
  return loadGame(userId);
}

function assertSeasonOpen(): void {
  if (isSeasonOver()) {
    throw new GameError("The bingo is over. Cards are locked.", 403);
  }
}

function parseTexts(value: unknown, mode: "draft" | "final"): string[] {
  if (!Array.isArray(value) || value.length !== GOAL_COUNT) {
    throw new GameError("A card needs exactly 16 goals.", 400);
  }
  return value.map((item, index) => {
    const parsed = parseGoalText(item);
    if (!parsed.ok) throw new GameError(parsed.error, 400);
    if (mode === "final" && parsed.text.length === 0) {
      throw new GameError(`Goal ${index + 1} is empty.`, 400);
    }
    return parsed.text;
  });
}

function parsePosition(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value >= GOAL_COUNT
  ) {
    throw new GameError("That square is not on the card.", 400);
  }
  return value;
}

function assertWrite(rows: CountRow[], lockedMessage: string): void {
  const row = rows[0];
  if (!row || row.shuffled === null || row.shuffled === undefined) {
    throw new GameError("The card table is not ready.", 500);
  }
  if (row.shuffled === true) {
    throw new GameError(lockedMessage, 409);
  }
  if (asInt(row.saved) !== GOAL_COUNT) {
    throw new GameError("Could not save the goals.", 500);
  }
}

function toGoal(row: GoalRow): Goal {
  return {
    ordinal: asInt(row.ordinal),
    position: row.position === null ? null : asInt(row.position),
    text: row.text,
    done: row.done === true,
    inProgress: row.done !== true && row.in_progress === true,
    doneAt: asIso(row.done_at),
  };
}

function toCard(userId: PlayerId, shuffled: boolean, goals: Goal[]): CardView {
  return {
    userId,
    displayName: displayName(userId),
    shuffled,
    goals,
    ...scoreGoals(goals),
  };
}

function asInt(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return 0;
}

function asIso(value: Date | string | null): string | null {
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
