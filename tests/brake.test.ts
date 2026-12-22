import { beforeEach, expect, it } from "vitest";
import type { Db } from "@/lib/db";
import { castVote } from "@/lib/services/voting";
import { listAudit, listHeld, restoreHeld } from "@/lib/services/admin";
import { createTestDb } from "./helpers/db";

let db: Db, tid: string, m: string, m2: string, n = 0;

beforeEach(async () => {
  db = await createTestDb();
  [{ id: tid }] = await db.query<{ id: string }>(`insert into tournaments (slug,name,category,status) values ('p','P','x','bracket') returning id`);
  const e = await db.query<{ id: string }>(`insert into entrants (tournament_id,ig_handle,display_name,status) values ($1,'a','A','approved'),($1,'b','B','approved') returning id`, [tid]);
  const [r] = await db.query<{ id: string }>(`insert into rounds (tournament_id,number,name,opens_at,closes_at,status) values ($1,1,'R',now(),now()+interval '1 day','open') returning id`, [tid]);
  [{ id: m2 }] = await db.query<{ id: string }>(`insert into matchups (round_id,slot,opens_at,closes_at,status,entrant_a_id,entrant_b_id) values ($1,1,now(),now()+interval '1 day','open',$2,$3) returning id`, [r.id, e[0].id, e[1].id]);
  [{ id: m }] = await db.query<{ id: string }>(`insert into matchups (round_id,slot,entrant_a_id,entrant_b_id,opens_at,closes_at,status) values ($1,0,$2,$3,now(),now()+interval '1 day','open') returning id`, [r.id, e[0].id, e[1].id]);
});

// Every vote is a new cookie on a new address, like the real thing.
async function vote(choice: "a" | "b", fp: string | null, seen = "now()", everyGame = false) {
  const [v] = await db.query<{ id: string }>(`insert into voters (cookie_id,fingerprint_hash,first_seen_at) values ($1,$2,${seen}) returning id`, [`c${++n}`, fp]);
  if (everyGame) await castVote({ matchupId: m2, choice: n % 2 ? "a" : "b", voterId: v.id, ipHash: `ip${n}` });
  return castVote({ matchupId: m, choice, voterId: v.id, ipHash: `ip${n}` });
}

it("holds a run of new voters on one setup, keeps them stored, and can count them later", async () => {
  for (let i = 0; i < 20; i++) expect((await vote("a", "bot")).kind).toBe("ok");
  expect(await vote("a", "bot")).toEqual({ kind: "ok", votesA: 8, votesB: 0 });
  // Other phones, and the other side, still count.
  expect(await vote("a", "fan")).toEqual({ kind: "ok", votesA: 9, votesB: 0 });
  expect(await vote("b", "bot")).toEqual({ kind: "ok", votesA: 9, votesB: 1 });
  const held = await listHeld(tid);
  expect(held).toHaveLength(1);
  expect(held[0]).toMatchObject({ held: 13, place: "A", opponent: "B" });
  expect((await listAudit()).length).toBe(0);
  expect(await restoreHeld({ matchupId: m, choice: "a" })).toEqual({ changed: 13 });
  const [row] = await db.query<{ votes_a: number; n: number }>(`select votes_a, (select count(*)::int from votes where choice='a' and not excluded) as n from matchups where id = $1`, [m]);
  expect(row).toEqual({ votes_a: 22, n: 22 });
  expect(await listHeld(tid)).toHaveLength(0);
});

it("does not hold a popular phone whose owners split their votes", async () => {
  for (let i = 0; i < 40; i++) await vote(i % 4 === 0 ? "b" : "a", "iphone");
  expect(await listHeld(tid)).toHaveLength(0);
});

it("holds repeat votes with no device info, and never holds a returning voter", async () => {
  for (let i = 0; i < 14; i++) await vote("a", null);
  expect((await listHeld(tid))[0].held).toBe(6);
  expect(await vote("a", null, "now() - interval '3 days'")).toMatchObject({ votesA: 9 });
});

it("still holds a one pick run when real people on the same phone vote for the other side in every game", async () => {
  for (let i = 0; i < 40; i++) {
    await vote("a", "iphone");
    if (i % 4 === 0) await vote("b", "iphone", "now()", true);
  }
  const [row] = await db.query<{ votes_a: number; votes_b: number }>(`select votes_a, votes_b from matchups where id = $1`, [m]);
  expect(row).toEqual({ votes_a: 8, votes_b: 10 });
  // A real person on that same phone who votes in every game is still counted.
  expect(await vote("a", "iphone", "now()", true)).toMatchObject({ votesA: 9 });
});
