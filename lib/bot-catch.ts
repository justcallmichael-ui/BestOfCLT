import type { Db } from "@/lib/db";
import { BRAKE, HOLD_ACTION } from "@/lib/brake";

/**
 * Bot catcher. One computer setup voting from many different addresses within minutes is a program
 * switching addresses. The vote that gives it away and the run's earlier votes are held: stored with
 * excluded = true plus the reason, never deleted, and the admin can count them again.
 *
 * Computers only. Thousands of identical iPhones share one setup, so in a busy hour real fans trip
 * this rule. Replayed on the pizza contest it held every known Elite 8 bot run and no phone votes.
 */
export const BOT_RUN = { addresses: 4, minutes: 10 } as const;
export const BOT_REASON = "bot_run";

export function isComputer(userAgent: string | null): boolean {
  return !!userAgent && /Windows NT|Macintosh|X11|CrOS/.test(userAgent) && !/Mobile|Android|iPhone|iPad/.test(userAgent);
}

/** True when this vote belongs to a bot run. Also holds the run's earlier votes in open games. */
export async function catchBotRun(
  db: Db,
  input: { matchupId: string; voterId: string; ipHash: string; now: Date },
): Promise<boolean> {
  if (process.env.BOT_CATCH === "off") return false;
  const [me] = await db.query<{ fp: string | null; is_new: boolean }>(
    `select fingerprint_hash as fp, first_seen_at > $2::timestamptz - make_interval(hours => $3::int) as is_new
     from voters where id = $1`,
    [input.voterId, input.now.toISOString(), BRAKE.newVoterHours],
  );
  if (!me?.fp || !me.is_new) return false;

  const run = await db.query<{ id: string; matchup_id: string; ip_hash: string; excluded: boolean; seen: boolean }>(
    `select v.id, v.matchup_id, v.ip_hash, v.excluded,
            exists (select 1 from audit_log l where l.action = $5 and l.details->>'voteId' = v.id::text) as seen
     from votes v join voters vo on vo.id = v.voter_id join matchups m on m.id = v.matchup_id
     where vo.fingerprint_hash = $1 and m.status = 'open'
       and m.round_id = (select round_id from matchups where id = $2)
       and vo.first_seen_at > $3::timestamptz - make_interval(hours => $6::int)
       and v.created_at > $3::timestamptz - make_interval(mins => $4::int)`,
    [me.fp, input.matchupId, input.now.toISOString(), BOT_RUN.minutes, HOLD_ACTION, BRAKE.newVoterHours],
  );
  if (new Set([input.ipHash, ...run.map((v) => v.ip_hash)]).size < BOT_RUN.addresses) return false;

  // Votes held before and then restored by the admin stay counted.
  const earlier = run.filter((v) => !v.excluded && !v.seen);
  if (earlier.length > 0) {
    await db.query(`select id from matchups where id = any($1::uuid[]) order by id for update`, [
      [...new Set(earlier.map((v) => v.matchup_id))],
    ]);
    await db.query(
      `with gone as (
         update votes set excluded = true where id = any($1::uuid[]) and not excluded returning id, matchup_id, choice
       ), noted as (
         insert into audit_log (actor, action, details)
         select 'system', $2, jsonb_build_object('voteId', id::text, 'matchupId', matchup_id::text, 'choice', choice, 'reason', $3::text) from gone
       )
       update matchups m set votes_a = m.votes_a - g.a, votes_b = m.votes_b - g.b
       from (select matchup_id, (count(*) filter (where choice = 'a'))::int as a, (count(*) filter (where choice = 'b'))::int as b
             from gone group by matchup_id) g
       where m.id = g.matchup_id`,
      [earlier.map((v) => v.id), HOLD_ACTION, BOT_REASON],
    );
  }
  return true;
}
