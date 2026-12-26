import { beforeEach, expect, it } from "vitest";
import type { Db } from "@/lib/db";
import { AREAS, PLACES } from "@/lib/places";
import { finishedContests, finishOrder, runOf } from "@/lib/services/contests";
import { nextTally, pickNext } from "@/lib/services/next-contest";
import { createTestDb } from "./helpers/db";

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

async function contest(status: string) {
  const [t] = await db.query<{ id: string }>(`insert into tournaments (slug,name,category,status) values ('pizza','P','pizza',$1) returning id`, [status]);
  const ids: string[] = [];
  for (const h of ["jamzpizzeria", "b", "c", "d"]) {
    const [e] = await db.query<{ id: string }>(`insert into entrants (tournament_id,ig_handle,display_name,status) values ($1,$2,$2,'approved') returning id`, [t.id, h]);
    ids.push(e.id);
  }
  const round = async (n: number, name: string, games: [string, string, string][]) => {
    const [r] = await db.query<{ id: string }>(`insert into rounds (tournament_id,number,name,opens_at,closes_at,status) values ($1,$2,$3,'2026-12-24','2026-12-25','closed') returning id`, [t.id, n, name]);
    for (const [i, g] of games.entries())
      await db.query(`insert into matchups (round_id,slot,entrant_a_id,entrant_b_id,winner_id,opens_at,closes_at,status) values ($1,$2,$3,$4,$5,'2026-12-24','2026-12-25','closed')`, [r.id, i, ...g]);
  };
  const [a, b, c, d] = ids;
  await round(1, "Final Four", [[a, b, a], [c, d, d]]);
  await round(2, "Championship", [[a, d, a]]);
}

it("lists a finished contest and how every place finished, once each", async () => {
  await contest("complete");
  expect(await finishedContests()).toEqual([
    { slug: "pizza", category: "Pizza", year: 2026, closedAt: expect.any(String), places: 4, champion: { igHandle: "jamzpizzeria", name: "Jamz Pizzeria" }, runnerUp: { igHandle: "d", name: "d" } },
  ]);
  const g = await finishOrder("pizza");
  expect(g.map((x) => [x.label, x.note, x.places.map((p) => p.igHandle)])).toEqual([
    ["1st Place", "Champion", ["jamzpizzeria"]],
    ["2nd Place", "Runner up", ["d"]],
    ["Final Four", "Also made the Final Four", ["b", "c"]],
  ]);
});

it("shows one place's run through the bracket", async () => {
  await contest("complete");
  expect(await runOf("pizza", "d")).toEqual([
    { round: "Final Four", won: true, opponent: { igHandle: "c", name: "c" } },
    { round: "Championship", won: false, opponent: { igHandle: "jamzpizzeria", name: "Jamz Pizzeria" } },
  ]);
});

it("keeps every restaurant page address and Google listing unique, and every area in use", () => {
  const uniq = (l: string[]) => expect(new Set(l).size).toBe(l.length);
  uniq(PLACES.map((p) => p.slug));
  uniq(PLACES.map((p) => p.handle));
  uniq(PLACES.flatMap((p) => p.spots.map((s) => s.placeId)));
  for (const a of Object.keys(AREAS)) expect(PLACES.some((p) => p.spots.some((s) => s.area === a))).toBe(true);
  expect(PLACES).toHaveLength(63);
});

it("does not list a contest that is still running", async () => {
  await contest("bracket");
  expect(await finishedContests()).toEqual([]);
});

it("never shows the practice contest as a winner", async () => {
  await contest("complete");
  await db.query(`update tournaments set slug = 'practice'`);
  expect(await finishedContests()).toEqual([]);
});

it("takes one next contest pick per person, lets them change it, and caps repeats", async () => {
  const voter = async (cookie: string, fp: string) =>
    (await db.query<{ id: string }>(`insert into voters (cookie_id,fingerprint_hash) values ($1,$2) returning id`, [cookie, fp]))[0].id;
  const v1 = await voter("1", "x");
  await pickNext({ choice: "Tacos", voterId: v1, ipHash: "ip" });
  expect(await pickNext({ choice: "BBQ", voterId: v1, ipHash: "ip" })).toMatchObject({ kind: "ok" });
  expect(await pickNext({ choice: "BBQ", voterId: await voter("2", "x"), ipHash: "ip" })).toEqual({ kind: "limited" });
  expect(await pickNext({ choice: "Tacos", voterId: await voter("3", "y"), ipHash: "ip" })).toMatchObject({ kind: "ok" });
  const t = await nextTally(v1);
  expect(t.mine).toBe("BBQ");
  expect(t.tally).toEqual([{ choice: "Burgers", votes: 0 }, { choice: "Tacos", votes: 1 }, { choice: "BBQ", votes: 1 }, { choice: "Brunch", votes: 0 }]);
});
