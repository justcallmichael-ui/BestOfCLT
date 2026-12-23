import type { Db } from "@/lib/db";
import { hashIp } from "@/lib/voter";

/**
 * One time cleanup, Dec 23 2026: votes in the Elite 8 that came from outside the US stop counting.
 * The addresses come from Cloudflare's logs and live in the NON_US_VOTER_IPS secret, never in this
 * repo. Votes are marked excluded, not deleted, and their ids go in the audit log so it can be undone.
 */
export const FOREIGN_CLEANUP = { slug: "pizza", round: 4, action: "votes.exclude_non_us" } as const;

export async function excludeForeignVotes(t: Db, now: Date): Promise<number> {
  const ips = (process.env.NON_US_VOTER_IPS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (ips.length === 0) return 0;
  const done = await t.query(`select 1 from audit_log where action = $1 limit 1`, [FOREIGN_CLEANUP.action]);
  if (done.length > 0) return 0;
  // The row lock makes a second caller wait; it then sees the audit row and stops.
  const games = await t.query<{ id: string; votes_a: number; votes_b: number }>(
    `select m.id, m.votes_a, m.votes_b from matchups m join rounds r on r.id = m.round_id join tournaments tn on tn.id = r.tournament_id
     where tn.slug = $1 and tn.status = 'bracket' and r.number = $2 and m.status = 'open' order by m.id for update of m`,
    [FOREIGN_CLEANUP.slug, FOREIGN_CLEANUP.round],
  );
  if (games.length === 0) return 0;
  const again = await t.query(`select 1 from audit_log where action = $1 limit 1`, [FOREIGN_CLEANUP.action]);
  if (again.length > 0) return 0;
  const ids = games.map((g) => g.id);
  const out = await t.query<{ id: string }>(
    `update votes set excluded = true where matchup_id = any($1::uuid[]) and ip_hash = any($2::text[]) and not excluded returning id`,
    [ids, ips.map(hashIp)],
  );
  await t.query(
    `update matchups m set
       votes_a = (select count(*)::int from votes v where v.matchup_id = m.id and v.choice = 'a' and not v.excluded),
       votes_b = (select count(*)::int from votes v where v.matchup_id = m.id and v.choice = 'b' and not v.excluded)
     where m.id = any($1::uuid[])`,
    [ids],
  );
  await t.query(
    `insert into audit_log (actor, action, details) values ('system', $1,
       jsonb_build_object('at', $2::text, 'count', $3::int, 'voteIds', $4::text[], 'games', $5::text[]))`,
    [FOREIGN_CLEANUP.action, now.toISOString(), out.length, out.map((v) => v.id), games.map((g) => `${g.id}:${g.votes_a}:${g.votes_b}`)],
  );
  return out.length;
}
