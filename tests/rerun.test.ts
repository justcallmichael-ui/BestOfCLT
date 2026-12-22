import { expect, it } from "vitest";
import { getDb, type Db } from "@/lib/db";
import { castVote } from "@/lib/services/voting";
import { advanceDueRounds } from "@/lib/services/bracket";
import { RERUNS } from "@/lib/rerun";
import { createTestDb } from "./helpers/db";

const at = new Date(RERUNS[0].at);
const plus = (h: number) => new Date(at.getTime() + h * 3600_000);

it("starts the Elite 8 over at 5 PM with the same places, then carries on a day later", async () => {
  const db: Db = process.env.REAL_PG ? getDb() : await createTestDb();
  const [{ id: tid }] = await db.query<{ id: string }>(`insert into tournaments (slug,name,category,status) values ('pizza','P','x','bracket') returning id`);
  const e = await db.query<{ id: string }>(`insert into entrants (tournament_id,ig_handle,display_name,status,seed) select $1::uuid,'e'||g,'E'||g,'approved',g from generate_series(1,8) g returning id`, [tid]);
  for (const [num, count] of [[4, 4], [5, 2], [6, 1]]) {
    const o = plus((num - 5) * 24), c = plus((num - 4) * 24);
    const st = num === 4 ? "open" : "scheduled";
    const [r] = await db.query<{ id: string }>(`insert into rounds (tournament_id,number,name,opens_at,closes_at,status) values ($1,$2,'R',$3,$4,$5) returning id`, [tid, num, o.toISOString(), c.toISOString(), st]);
    for (let s = 0; s < count; s++)
      await db.query(`insert into matchups (round_id,slot,entrant_a_id,entrant_b_id,opens_at,closes_at,status) values ($1,$2,$3,$4,$5,$6,$7)`, [r.id, s, num === 4 ? e[s * 2].id : null, num === 4 ? e[s * 2 + 1].id : null, o.toISOString(), c.toISOString(), st]);
  }
  const games = () => db.query<{ id: string; number: number; status: string; a: string; b: string; votes_a: number; votes_b: number; winner_id: string | null; opens_at: Date; closes_at: Date }>(
    `select m.id, r.number, m.status, m.entrant_a_id a, m.entrant_b_id b, m.votes_a, m.votes_b, m.winner_id, m.opens_at, m.closes_at from matchups m join rounds r on r.id=m.round_id order by r.number, m.slot`);
  const [v] = await db.query<{ id: string }>(`insert into voters (cookie_id) values ('c1') returning id`);
  const before = await games();
  await castVote({ matchupId: before[0].id, choice: "a", voterId: v.id, ipHash: "i", now: plus(-1) });

  await advanceDueRounds(plus(-0.01));
  expect((await games())[0].votes_a).toBe(1);

  await Promise.all([advanceDueRounds(plus(0)), advanceDueRounds(plus(0.001))]);
  await advanceDueRounds(plus(0.01));
  const now = await games();
  for (let i = 0; i < 4; i++) {
    expect(now[i]).toMatchObject({ status: "open", a: before[i].a, b: before[i].b, votes_a: 0, votes_b: 0, winner_id: null });
    expect(new Date(now[i].closes_at)).toEqual(plus(24));
  }
  expect(now.slice(4).map((g) => [g.status, new Date(g.opens_at).toISOString()])).toEqual([
    ["scheduled", plus(24).toISOString()], ["scheduled", plus(24).toISOString()], ["scheduled", plus(48).toISOString()],
  ]);
  expect((await db.query<{ n: number }>(`select count(*)::int n from votes_archive`))[0].n).toBe(1);
  const [round] = await db.query<{ status: string; closes_at: Date }>(`select status, closes_at from rounds where number=4`);
  expect([round.status, new Date(round.closes_at)]).toEqual(["open", plus(24)]);

  // The same person can vote again, and may pick the other side.
  expect(await castVote({ matchupId: before[0].id, choice: "b", voterId: v.id, ipHash: "i", now: plus(1) })).toEqual({ kind: "ok", votesA: 0, votesB: 1 });
  await advanceDueRounds(plus(24));
  const end = await games();
  expect(end[0]).toMatchObject({ status: "closed", winner_id: before[0].b });
  expect(end[4]).toMatchObject({ number: 5, status: "open", a: before[0].b });
});
