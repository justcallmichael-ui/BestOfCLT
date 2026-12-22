import type { Db } from "@/lib/db";

/**
 * A round that starts over instead of closing. At `at`, the games of that round that opened
 * earlier go back to zero with the same places and a fresh window, and later rounds move back
 * by the same length. Old votes are moved to votes_archive, never deleted, so everyone can
 * vote again. Runs once: after it, the games open at `at`, so they no longer match.
 */
export const RERUNS = [{ slug: "pizza", round: 4, at: "2026-12-22T22:00:00.000Z", hours: 24 }] as const;

export type Rerun = { slug: string; round: number; at: string; hours: number };

export async function applyReruns(t: Db, now: Date, reruns: readonly Rerun[] = RERUNS): Promise<string[]> {
  const touched: string[] = [];
  for (const r of reruns) {
    if (now.getTime() < Date.parse(r.at)) continue;
    // The row lock makes a second caller wait, then find nothing left to do.
    const games = await t.query<{ id: string; tournament_id: string }>(
      `select m.id, r.tournament_id from matchups m join rounds r on r.id = m.round_id join tournaments tn on tn.id = r.tournament_id
       where tn.slug = $1 and tn.status = 'bracket' and r.number = $2 and m.status = 'open' and m.opens_at < $3::timestamptz
       order by m.id for update of m`,
      [r.slug, r.round, r.at],
    );
    if (games.length === 0) continue;
    const ids = games.map((g) => g.id);
    const tid = games[0].tournament_id;
    await t.query(
      `create table if not exists votes_archive (
         id uuid primary key, matchup_id uuid not null, voter_id uuid not null, choice text not null, ip_hash text not null,
         excluded boolean not null, created_at timestamptz not null, archived_at timestamptz not null default now())`,
    );
    await t.query(`alter table votes_archive enable row level security`);
    const moved = await t.query<{ n: number }>(
      `with gone as (delete from votes where matchup_id = any($1::uuid[]) returning *),
            kept as (insert into votes_archive (id, matchup_id, voter_id, choice, ip_hash, excluded, created_at)
                     select id, matchup_id, voter_id, choice, ip_hash, excluded, created_at from gone returning 1)
       select count(*)::int as n from kept`,
      [ids],
    );
    await t.query(
      `update matchups set votes_a = 0, votes_b = 0, opens_at = $2::timestamptz,
         closes_at = $2::timestamptz + make_interval(hours => $3::int) where id = any($1::uuid[])`,
      [ids, r.at, r.hours],
    );
    await t.query(
      `update matchups m set opens_at = m.opens_at + make_interval(hours => $3::int), closes_at = m.closes_at + make_interval(hours => $3::int)
       from rounds r where r.id = m.round_id and r.tournament_id = $1 and r.number > $2 and m.status = 'scheduled'`,
      [tid, r.round, r.hours],
    );
    await t.query(
      `insert into audit_log (actor, action, details) values ('system', 'round.rerun',
         jsonb_build_object('tournamentId', $1::text, 'round', $2::int, 'games', $3::int, 'votesArchived', $4::int))`,
      [tid, r.round, games.length, Number(moved[0]?.n ?? 0)],
    );
    touched.push(tid);
  }
  return touched;
}
