import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db";
import { createTestDb } from "./helpers/db";
import { advanceDueRounds } from "@/lib/services/bracket";

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

const CLOSE = new Date("2030-01-10T22:00:00Z");

async function setup(n: number) {
  const [t] = await db.query<{ id: string }>(
    `insert into tournaments (slug, name, category, status, field_size, nominations_close_at)
     values ('pizza', 'Pizza', 'pizza', 'nominations', 64, $1::timestamptz) returning id`,
    [CLOSE.toISOString()],
  );
  for (let i = 0; i < n; i++) {
    await db.query(
      `insert into entrants (tournament_id, ig_handle, display_name, status, upvote_count, first_nominated_at)
       values ($1, $2, $2, 'approved', $3, now())`,
      [t.id, `p${i}`, 100 - i],
    );
  }
  return t.id;
}

describe("auto start", () => {
  it("does nothing before upvoting closes", async () => {
    const id = await setup(20);
    await advanceDueRounds(new Date(CLOSE.getTime() - 60_000), db);
    const [t] = await db.query<{ status: string }>("select status from tournaments where id = $1", [id]);
    expect(t.status).toBe("nominations");
  });

  it("starts the bracket at the close time with round one open for 24 hours", async () => {
    const id = await setup(20);
    await advanceDueRounds(new Date(CLOSE.getTime() + 60_000), db);
    const [t] = await db.query<{ status: string }>("select status from tournaments where id = $1", [id]);
    expect(t.status).toBe("bracket");
    const open = await db.query<{ opens_at: Date; closes_at: Date }>(
      `select m.opens_at, m.closes_at from matchups m join rounds r on r.id = m.round_id
       where r.tournament_id = $1 and m.status = 'open'`,
      [id],
    );
    expect(open.length).toBeGreaterThan(0);
    for (const m of open) {
      expect(new Date(m.opens_at).toISOString()).toBe(CLOSE.toISOString());
      expect(new Date(m.closes_at).getTime() - new Date(m.opens_at).getTime()).toBe(24 * 3600_000);
    }
    // A second call is harmless.
    await advanceDueRounds(new Date(CLOSE.getTime() + 120_000), db);
  });
});
