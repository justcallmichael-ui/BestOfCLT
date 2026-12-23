import type { Db } from "@/lib/db";
import { hashIp } from "@/lib/voter";

/**
 * Review of suspicious addresses in the open games from the Elite 8 on. REVIEW_IPS is a secret holding
 * {"group": ["address", ...]}. This only counts and logs totals per place. A group stops counting
 * only when its name is also in REVIEW_EXCLUDE, set after Michael says yes. Votes are never deleted.
 */
const ACTION = "votes.exclude_reviewed";
let logged = 0;

function groups(): [string, string[]][] {
  try {
    return Object.entries(JSON.parse(process.env.REVIEW_IPS || "{}") as Record<string, string[]>);
  } catch {
    return [];
  }
}

const OPEN = `select m.id from matchups m join rounds r on r.id = m.round_id join tournaments tn on tn.id = r.tournament_id
  where tn.slug = 'pizza' and tn.status = 'bracket' and r.number >= 4 and m.status = 'open'`;

export async function reviewVotes(t: Db, now: Date): Promise<void> {
  const all = groups();
  if (all.length === 0) return;
  if (now.getTime() - logged > 30_000) {
    logged = now.getTime();
    for (const [name, ips] of all) {
      const rows = await t.query(
        `select e.display_name as place, count(*)::int as votes, (count(*) filter (where v.excluded))::int as already_out
         from votes v join matchups m on m.id = v.matchup_id
         join entrants e on e.id = case when v.choice = 'a' then m.entrant_a_id else m.entrant_b_id end
         where v.matchup_id in (${OPEN}) and v.ip_hash = any($1::text[]) group by 1 order by 2 desc`,
        [ips.map(hashIp)],
      );
      console.log(`vote-review ${name} ${JSON.stringify(rows)}`);
    }
  }
  const out = (process.env.REVIEW_EXCLUDE ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  for (const [name, ips] of all) {
    if (!out.includes(name)) continue;
    const games = await t.query<{ id: string }>(`${OPEN} order by m.id for update of m`);
    if (games.length === 0) return;
    const done = await t.query(`select 1 from audit_log where action = $1 and details->>'group' = $2 limit 1`, [ACTION, name]);
    if (done.length > 0) continue;
    const ids = games.map((g) => g.id);
    const gone = await t.query<{ id: string }>(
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
      `insert into audit_log (actor, action, details) values ('admin', $1, jsonb_build_object('group', $2::text, 'count', $3::int, 'voteIds', $4::text[]))`,
      [ACTION, name, gone.length, gone.map((v) => v.id)],
    );
  }
}
