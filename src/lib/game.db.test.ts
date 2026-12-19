import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { Pool } from "pg";
import { loadLocalEnv } from "../../scripts/load-env";
import { applyCardAction, loadGame } from "./game";
import { runMigration } from "./migrate";
import { statusFromFlags } from "./status";

loadLocalEnv();

const databaseUrl = process.env.DATABASE_URL;
const local =
  typeof databaseUrl === "string" &&
  (databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1"));

const texts = Array.from({ length: 16 }, (_, index) => `Goal ${index + 1}`);

describe("card status database", { skip: !local }, () => {
  let pool: Pool;

  before(async () => {
    pool = new Pool({ connectionString: databaseUrl, max: 2 });
    await resetLegacySchema(pool);
    await seedLegacyMarks(pool);
    await runMigration();
  });

  after(async () => {
    await pool.end();
  });

  it("adds in_progress without resetting existing done marks", async () => {
    const rows = await pool.query<{
      ordinal: number;
      done: boolean;
      in_progress: boolean;
      done_at: Date | null;
    }>(
      `SELECT ordinal, done, in_progress, done_at
       FROM goals
       WHERE user_id = 'moe'
       ORDER BY ordinal`,
    );
    assert.equal(rows.rows.length, 16);
    const first = rows.rows[0];
    const second = rows.rows[1];
    assert.ok(first);
    assert.ok(second);
    assert.equal(first.done, true);
    assert.equal(first.in_progress, false);
    assert.ok(first.done_at);
    assert.equal(second.done, false);
    assert.equal(second.in_progress, false);
    assert.equal(statusFromFlags(first.done, first.in_progress), "done");
    assert.equal(statusFromFlags(second.done, second.in_progress), "unmarked");

    const game = await loadGame("moe");
    assert.equal(game.cards.moe.goals[0]?.done, true);
    assert.equal(game.cards.moe.goals[0]?.inProgress, false);
    assert.equal(game.cards.moe.markedCount, 1);
    assert.equal(game.cards.moe.inProgressCount, 0);
  });

  it("cycles a square through in progress and done, and ignores in progress for bingo", async () => {
    await applyCardAction("moe", { action: "reset" });
    await applyCardAction("hyeiin", { action: "reset" });
    const shuffled = await applyCardAction("moe", { action: "shuffle", texts });
    assert.equal(shuffled.cards.moe.shuffled, true);

    const first = positionOf(shuffled.cards.moe.goals, 0);
    const afterStart = await applyCardAction("moe", {
      action: "toggle",
      position: first,
    });
    const started = goalAt(afterStart.cards.moe.goals, first);
    assert.equal(started.inProgress, true);
    assert.equal(started.done, false);
    assert.equal(afterStart.cards.moe.markedCount, 0);
    assert.equal(afterStart.cards.moe.inProgressCount, 1);
    assert.equal(afterStart.cards.moe.bingoCount, 0);

    const friendView = await loadGame("hyeiin");
    const friendSees = goalAt(friendView.cards.moe.goals, first);
    assert.equal(friendSees.inProgress, true);
    assert.equal(friendSees.done, false);

    const afterDone = await applyCardAction("moe", {
      action: "toggle",
      position: first,
    });
    const finished = goalAt(afterDone.cards.moe.goals, first);
    assert.equal(finished.done, true);
    assert.equal(finished.inProgress, false);
    assert.ok(finished.doneAt);
    assert.equal(afterDone.cards.moe.markedCount, 1);
    assert.equal(afterDone.cards.moe.inProgressCount, 0);

    const afterClear = await applyCardAction("moe", {
      action: "toggle",
      position: first,
    });
    const cleared = goalAt(afterClear.cards.moe.goals, first);
    assert.equal(cleared.done, false);
    assert.equal(cleared.inProgress, false);
    assert.equal(cleared.doneAt, null);
    assert.equal(afterClear.cards.moe.markedCount, 0);
  });

  it("does not award a bingo when the last square of a line is only in progress", async () => {
    await applyCardAction("moe", { action: "reset" });
    const shuffled = await applyCardAction("moe", { action: "shuffle", texts });
    const line = [0, 1, 2, 3];
    for (const position of line.slice(0, 3)) {
      await applyCardAction("moe", { action: "toggle", position });
      await applyCardAction("moe", { action: "toggle", position });
    }
    const waiting = await applyCardAction("moe", {
      action: "toggle",
      position: 3,
    });
    assert.equal(waiting.cards.moe.markedCount, 3);
    assert.equal(waiting.cards.moe.inProgressCount, 1);
    assert.equal(waiting.cards.moe.bingoCount, 0);

    const bingo = await applyCardAction("moe", { action: "toggle", position: 3 });
    assert.equal(bingo.cards.moe.markedCount, 4);
    assert.equal(bingo.cards.moe.inProgressCount, 0);
    assert.equal(bingo.cards.moe.bingoCount, 1);
    assert.equal(shuffled.cards.moe.shuffled, true);
  });

  it("keeps in-progress squares through text edits and clears them on reset", async () => {
    await applyCardAction("moe", { action: "reset" });
    await applyCardAction("moe", { action: "shuffle", texts });
    await applyCardAction("moe", { action: "toggle", position: 5 });
    const edited = await applyCardAction("moe", {
      action: "edit",
      position: 5,
      text: "Updated goal",
    });
    const square = goalAt(edited.cards.moe.goals, 5);
    assert.equal(square.text, "Updated goal");
    assert.equal(square.inProgress, true);
    assert.equal(square.done, false);

    const reset = await applyCardAction("moe", { action: "reset" });
    assert.equal(reset.cards.moe.shuffled, false);
    assert.equal(reset.cards.moe.goals.length, 0);
    assert.equal(reset.cards.moe.inProgressCount, 0);
    assert.equal(reset.cards.moe.markedCount, 0);
  });
});

function positionOf(
  goals: { ordinal: number; position: number | null }[],
  ordinal: number,
): number {
  const goal = goals.find((item) => item.ordinal === ordinal);
  if (goal?.position === null || goal?.position === undefined) {
    throw new Error("Shuffled goal is missing a position.");
  }
  return goal.position;
}

function goalAt(
  goals: {
    position: number | null;
    text: string;
    done: boolean;
    inProgress: boolean;
    doneAt: string | null;
  }[],
  position: number,
) {
  const goal = goals.find((item) => item.position === position);
  if (!goal) throw new Error(`No goal at position ${position}.`);
  return goal;
}

async function resetLegacySchema(pool: Pool): Promise<void> {
  await pool.query("DROP TABLE IF EXISTS goals");
  await pool.query("DROP TABLE IF EXISTS login_attempts");
  await pool.query("DROP TABLE IF EXISTS cards");
  await pool.query(`
    CREATE TABLE cards (
      user_id TEXT PRIMARY KEY,
      shuffled BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE goals (
      user_id TEXT NOT NULL REFERENCES cards (user_id) ON DELETE CASCADE,
      ordinal INTEGER NOT NULL CHECK (ordinal >= 0 AND ordinal < 16),
      position INTEGER CHECK (position IS NULL OR (position >= 0 AND position < 16)),
      text TEXT NOT NULL CHECK (char_length(text) <= 80),
      done BOOLEAN NOT NULL DEFAULT FALSE,
      done_at TIMESTAMPTZ,
      PRIMARY KEY (user_id, ordinal),
      CHECK (
        (done = TRUE AND done_at IS NOT NULL)
        OR (done = FALSE AND done_at IS NULL)
      )
    )
  `);
  await pool.query(`INSERT INTO cards (user_id, shuffled) VALUES ('moe', TRUE), ('hyeiin', FALSE)`);
}

async function seedLegacyMarks(pool: Pool): Promise<void> {
  for (let ordinal = 0; ordinal < 16; ordinal += 1) {
    const done = ordinal === 0;
    await pool.query(
      `INSERT INTO goals (user_id, ordinal, position, text, done, done_at)
       VALUES ('moe', $1, $2, $3, $4, $5)`,
      [
        ordinal,
        ordinal,
        `Legacy ${ordinal + 1}`,
        done,
        done ? new Date("2026-12-01T00:00:00.000Z") : null,
      ],
    );
  }
}
