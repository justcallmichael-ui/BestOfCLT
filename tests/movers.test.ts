import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db";
import { createTestDb } from "./helpers/db";
import { getMovers } from "@/lib/services/movers";

let db: Db;
let n = 0;
const NOW = new Date("2030-01-10T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

beforeEach(async () => {
  db = await createTestDb();
});

async function place(tid: string, handle: string, nominatedHoursAgo: number, upvoteHoursAgo: number[], status = "approved") {
  const [e] = await db.query<{ id: string }>(
    `insert into entrants (tournament_id, ig_handle, display_name, status, upvote_count, first_nominated_at)
     values ($1, $2, $3, $4, $5, $6::timestamptz) returning id`,
    [tid, handle, handle.toUpperCase(), status, upvoteHoursAgo.length, hoursAgo(nominatedHoursAgo)],
  );
  for (const h of upvoteHoursAgo) {
    n++;
    const [v] = await db.query<{ id: string }>("insert into voters (cookie_id) values ($1) returning id", [`c-${n}`]);
    await db.query("insert into upvotes (entrant_id, voter_id, ip_hash, created_at) values ($1, $2, 'x', $3::timestamptz)", [
      e.id,
      v.id,
      hoursAgo(h),
    ]);
  }
  return e.id;
}

describe("getMovers", () => {
  it("ranks now and before the window, and counts gains inside it", async () => {
    const [t] = await db.query<{ id: string }>(
      "insert into tournaments (slug, name, category, status) values ('p', 'P', 'pizza', 'nominations') returning id",
    );
    // A led 3 to 1 a day ago; B gained 4 since and now leads.
    await place(t.id, "a", 72, [50, 40, 30]);
    await place(t.id, "b", 72, [50, 5, 4, 3, 2]);
    // C is brand new in the window.
    await place(t.id, "c", 2, [1]);
    // Rejected places are left out.
    await place(t.id, "r", 72, [50, 1, 1, 1, 1, 1, 1], "rejected");

    const m = await getMovers(t.id, 24, NOW, db);
    expect(m.map((x) => x.handle)).toEqual(["b", "a", "c"]);
    expect(m[0]).toMatchObject({ upvotes: 5, gained: 4, rankNow: 1, rankBefore: 2, change: 1 });
    expect(m[1]).toMatchObject({ upvotes: 3, gained: 0, rankNow: 2, rankBefore: 1, change: -1 });
    expect(m[2]).toMatchObject({ upvotes: 1, gained: 1, rankNow: 3, rankBefore: null, change: null });
  });
});
