import { afterEach, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db";
import { advanceDueRounds } from "@/lib/services/bracket";
import { hashIp } from "@/lib/voter";
import { createTestDb } from "./helpers/db";

afterEach(() => vi.unstubAllEnvs());

it("stops counting listed addresses once, keeps the rest, and changes the winner", async () => {
  vi.stubEnv("IP_HASH_SALT", "s");
  const db: Db = await createTestDb();
  const now = new Date("2026-12-23T21:20:00Z");
  const [{ id: tid }] = await db.query<{ id: string }>(`insert into tournaments (slug,name,category,status) values ('pizza','P','x','bracket') returning id`);
  const e = await db.query<{ id: string }>(`insert into entrants (tournament_id,ig_handle,display_name,status,seed) select $1::uuid,'e'||g,'E'||g,'approved',g from generate_series(1,2) g returning id`, [tid]);
  const [r] = await db.query<{ id: string }>(`insert into rounds (tournament_id,number,name,opens_at,closes_at,status) values ($1,4,'R','2026-12-22T22:00:00Z','2026-12-23T22:00:00Z','open') returning id`, [tid]);
  const [m] = await db.query<{ id: string }>(`insert into matchups (round_id,slot,entrant_a_id,entrant_b_id,opens_at,closes_at,status,votes_a,votes_b) values ($1,0,$2,$3,'2026-12-22T22:00:00Z','2026-12-23T22:00:00Z','open',2,1) returning id`, [r.id, e[0].id, e[1].id]);
  const vote = async (c: string, choice: string, ip: string) => {
    const [v] = await db.query<{ id: string }>(`insert into voters (cookie_id) values ($1) returning id`, [c]);
    await db.query(`insert into votes (matchup_id,voter_id,choice,ip_hash) values ($1,$2,$3,$4)`, [m.id, v.id, choice, hashIp(ip)]);
  };
  await vote("1", "a", "9.9.9.9"); await vote("2", "a", "2a00::1"); await vote("3", "b", "1.1.1.1");
  const score = async () => (await db.query(`select votes_a a, votes_b b from matchups`))[0];

  await advanceDueRounds(now);
  expect(await score()).toEqual({ a: 2, b: 1 }); // no list, nothing happens
  vi.stubEnv("NON_US_VOTER_IPS", "9.9.9.9,2a00::1");
  await advanceDueRounds(now);
  await advanceDueRounds(now);
  expect(await score()).toEqual({ a: 0, b: 1 });
  const log = await db.query<{ details: { count: number; voteIds: string[] } }>(`select details from audit_log where action='votes.exclude_non_us'`);
  expect(log).toHaveLength(1);
  expect(log[0].details.count).toBe(2);
  expect((await db.query(`select 1 from votes`)).length).toBe(3);
  // Review groups only count until their name is approved.
  await vote("4", "b", "2.2.2.2"); await vote("5", "a", "3.3.3.3");
  await db.query(`update matchups set votes_a = 1, votes_b = 2`);
  const spy = vi.spyOn(console, "log").mockImplementation(() => {});
  vi.stubEnv("REVIEW_IPS", JSON.stringify({ A: ["2.2.2.2"], B: ["3.3.3.3"] }));
  await advanceDueRounds(now);
  expect(spy.mock.calls.flat().join()).toContain('vote-review A [{"place":"E2","votes":1,"already_out":0}]');
  expect(await score()).toEqual({ a: 1, b: 2 });
  vi.stubEnv("REVIEW_EXCLUDE", "B");
  await advanceDueRounds(now); await advanceDueRounds(now);
  expect(await score()).toEqual({ a: 0, b: 2 });
  await advanceDueRounds(new Date("2026-12-23T22:00:01Z"));
  expect((await db.query<{ w: string }>(`select winner_id w from matchups`))[0].w).toBe(e[1].id);
});
