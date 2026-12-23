import { beforeEach, expect, it } from "vitest";
import type { Db } from "@/lib/db";
import { isComputer } from "@/lib/bot-catch";
import { listHeld, restoreHeld } from "@/lib/services/admin";
import { castVote } from "@/lib/services/voting";
import { createTestDb } from "./helpers/db";

let db: Db, tid: string, m: string, m2: string, n = 0;

// Three open games, so the one vote per device limit for the last two rounds stays out of the way.
beforeEach(async () => {
  db = await createTestDb();
  [{ id: tid }] = await db.query<{ id: string }>(`insert into tournaments (slug,name,category,status) values ('p','P','x','bracket') returning id`);
  const e = await db.query<{ id: string }>(`insert into entrants (tournament_id,ig_handle,display_name,status) values ($1,'a','A','approved'),($1,'b','B','approved') returning id`, [tid]);
  const [r] = await db.query<{ id: string }>(`insert into rounds (tournament_id,number,name,opens_at,closes_at,status) values ($1,1,'R',now(),now()+interval '1 day','open') returning id`, [tid]);
  const ms = await db.query<{ id: string }>(`insert into matchups (round_id,slot,opens_at,closes_at,status,entrant_a_id,entrant_b_id) values ($1,0,now(),now()+interval '1 day','open',$2,$3),($1,1,now(),now()+interval '1 day','open',$2,$3),($1,2,now(),now()+interval '1 day','open',$2,$3) returning id`, [r.id, e[0].id, e[1].id]);
  [m, m2] = ms.map((x) => x.id);
});

async function vote(o: { fp?: string | null; ip?: string; computer?: boolean; game?: string; choice?: "a" | "b"; at?: number; seen?: string } = {}) {
  const [v] = await db.query<{ id: string }>(
    `insert into voters (cookie_id,fingerprint_hash,first_seen_at) values ($1,$2,${o.seen ?? "now()"}) returning id`,
    [`c${++n}`, o.fp === undefined ? "bot" : o.fp],
  );
  return castVote({
    matchupId: o.game ?? m, choice: o.choice ?? "a", voterId: v.id, ipHash: o.ip ?? `ip${n}`,
    computer: o.computer ?? true, now: new Date(Date.now() + (o.at ?? 0) * 60_000),
  });
}
const counts = async (id: string) => {
  const [c] = await db.query<{ a: number; b: number; ra: number; rb: number }>(
    `select votes_a as a, votes_b as b, (select count(*)::int from votes where matchup_id=$1 and choice='a' and not excluded) as ra,
     (select count(*)::int from votes where matchup_id=$1 and choice='b' and not excluded) as rb from matchups where id=$1`, [id]);
  expect([c.a, c.b]).toEqual([c.ra, c.rb]);
  return [c.a, c.b];
};

it("holds the whole run on the fourth address, across games and sides, with the reason saved", async () => {
  await vote();
  await vote({ choice: "b" });
  await vote({ game: m2 });
  expect(await counts(m)).toEqual([1, 1]);
  expect(await vote()).toEqual({ kind: "ok", votesA: 0, votesB: 0 });
  await vote({ game: m2 });
  expect(await counts(m)).toEqual([0, 0]);
  expect(await counts(m2)).toEqual([0, 0]);
  const [r] = await db.query<{ n: number; all: number }>(
    `select (count(*) filter (where details->>'reason' = 'bot_run'))::int as n, (select count(*)::int from votes) as all from audit_log`);
  expect(r).toEqual({ n: 5, all: 5 });
});

it("leaves phones alone, even in a rush", async () => {
  for (let i = 0; i < 40; i++) await vote({ computer: false, choice: i % 3 ? "a" : "b" });
  expect(await listHeld(tid)).toHaveLength(0);
});

it("leaves one office, slow arrivals, other setups, unknown setups and known voters alone", async () => {
  for (let i = 0; i < 4; i++) await vote({ fp: "office", ip: "same", choice: i % 2 ? "a" : "b" });
  for (let i = 0; i < 5; i++) await vote({ fp: "slow", at: i * 5, choice: i % 2 ? "a" : "b" });
  for (let i = 0; i < 5; i++) await vote({ fp: `own${i}` });
  for (let i = 0; i < 5; i++) await vote({ fp: null, choice: i % 2 ? "a" : "b" });
  for (let i = 0; i < 5; i++) await vote({ fp: "old", seen: "now() - interval '3 days'" });
  expect(await listHeld(tid)).toHaveLength(0);
  expect((await counts(m)).reduce((a, b) => a + b)).toBe(24);
});

it("keeps votes the admin counted again", async () => {
  for (let i = 0; i < 4; i++) await vote();
  expect(await restoreHeld({ matchupId: m, choice: "a" })).toEqual({ changed: 4 });
  await vote();
  expect(await counts(m)).toEqual([4, 0]);
});

it("tells computers from phones", () => {
  expect(isComputer("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/152.0")).toBe(true);
  expect(isComputer("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/150.0")).toBe(true);
  expect(isComputer("Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Mobile/15E148")).toBe(false);
  expect(isComputer("Mozilla/5.0 (Linux; Android 10; K) Chrome/159.0 Mobile")).toBe(false);
  expect(isComputer(null)).toBe(false);
});
