import type { Db } from "@/lib/db";

/**
 * Vote brake. One device setup arriving again and again as a brand new voter, nearly always
 * picking the same side of a game, is one person or program voting repeatedly. Changing the
 * address or clearing cookies does not change the device setup. Votes past the limit are stored
 * with excluded = true (held for review), never deleted. The same rule applies to every place.
 */
export const BRAKE = {
  perHour: 12,
  perSixHours: 25,
  /** Same side must outnumber the other side by at least this much; real phones split. */
  lopsided: 9,
  /**
   * Voters who picked in only one game are compared only with each other, so real people who
   * share a common phone and vote in every game cannot hide a run of one pick voters.
   */
  onePick: { perHour: 8, perSixHours: 15, perDay: 25, lopsided: 3 },
  /** People first seen longer ago than this are never held. */
  newVoterHours: 48,
} as const;

export const HOLD_ACTION = "votes.hold";

export async function shouldHoldVote(
  db: Db,
  input: { matchupId: string; choice: "a" | "b"; voterId: string; now: Date },
): Promise<boolean> {
  if (process.env.VOTE_BRAKE === "off") return false;
  const [me] = await db.query<{ fp: string; is_new: boolean }>(
    `select coalesce(fingerprint_hash, '') as fp,
            first_seen_at > $2::timestamptz - make_interval(hours => $3::int) as is_new
     from voters where id = $1`,
    [input.voterId, input.now.toISOString(), BRAKE.newVoterHours],
  );
  if (!me?.is_new) return false;
  // Held votes count here too, so the brake stays on while the same setup keeps coming.
  const [n] = await db.query<{ s1: number; o1: number; s6: number; o6: number }>(
    `select
       (count(*) filter (where v.choice = $2 and v.created_at > $5::timestamptz - interval '1 hour'))::int as s1,
       (count(*) filter (where v.choice <> $2 and v.created_at > $5::timestamptz - interval '1 hour'))::int as o1,
       (count(*) filter (where v.choice = $2))::int as s6,
       (count(*) filter (where v.choice <> $2))::int as o6
     from votes v join voters vo on vo.id = v.voter_id
     where v.matchup_id = $1 and v.voter_id <> $3 and coalesce(vo.fingerprint_hash, '') = $4
       and v.created_at > $5::timestamptz - interval '6 hours'`,
    [input.matchupId, input.choice, input.voterId, me.fp, input.now.toISOString()],
  );
  const over = (same: number, other: number, limit: number, lopsided: number = BRAKE.lopsided) =>
    same >= limit && other * lopsided <= same;
  if (over(Number(n.s1), Number(n.o1), BRAKE.perHour) || over(Number(n.s6), Number(n.o6), BRAKE.perSixHours)) return true;

  // This voter already picked in another game this round, so the one pick rule does not apply.
  const [mine] = await db.query<{ n: number }>(
    `select count(*)::int as n from votes v join matchups m on m.id = v.matchup_id
     where v.voter_id = $1 and v.matchup_id <> $2 and m.round_id = (select round_id from matchups where id = $2)`,
    [input.voterId, input.matchupId],
  );
  if (Number(mine.n) > 0) return false;
  const [p] = await db.query<{ s1: number; o1: number; s6: number; o6: number; s24: number; o24: number }>(
    `select
       (count(*) filter (where v.choice = $2 and v.created_at > $5::timestamptz - interval '1 hour'))::int as s1,
       (count(*) filter (where v.choice <> $2 and v.created_at > $5::timestamptz - interval '1 hour'))::int as o1,
       (count(*) filter (where v.choice = $2 and v.created_at > $5::timestamptz - interval '6 hours'))::int as s6,
       (count(*) filter (where v.choice <> $2 and v.created_at > $5::timestamptz - interval '6 hours'))::int as o6,
       (count(*) filter (where v.choice = $2))::int as s24,
       (count(*) filter (where v.choice <> $2))::int as o24
     from votes v join voters vo on vo.id = v.voter_id
     where v.matchup_id = $1 and v.voter_id <> $3 and coalesce(vo.fingerprint_hash, '') = $4
       and v.created_at > $5::timestamptz - interval '24 hours'
       and not exists (
         select 1 from votes v2 join matchups m2 on m2.id = v2.matchup_id
         where v2.voter_id = v.voter_id and v2.matchup_id <> $1
           and m2.round_id = (select round_id from matchups where id = $1))`,
    [input.matchupId, input.choice, input.voterId, me.fp, input.now.toISOString()],
  );
  const one = BRAKE.onePick;
  return (
    over(Number(p.s1), Number(p.o1), one.perHour, one.lopsided) ||
    over(Number(p.s6), Number(p.o6), one.perSixHours, one.lopsided) ||
    over(Number(p.s24), Number(p.o24), one.perDay, one.lopsided)
  );
}
