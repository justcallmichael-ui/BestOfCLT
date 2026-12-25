import { getDb } from "@/lib/db";

/** Temporary: logs totals (no personal data) for the page about cheating. Reads only. */
let done = false;
export async function logVoteFacts(): Promise<void> {
  if (done) return;
  done = true;
  const db = getDb();
  const q: Record<string, string> = {
    rounds: `select r.number, count(*)::int as cast, (count(*) filter (where v.excluded))::int as out,
        (count(*) filter (where v.excluded and v.choice = 'a'))::int as out_a, (count(*) filter (where v.excluded and v.choice = 'b'))::int as out_b
      from votes v join matchups m on m.id = v.matchup_id join rounds r on r.id = m.round_id join tournaments t on t.id = r.tournament_id
      where t.slug = 'pizza' group by 1 order by 1`,
    held: `select r.number, coalesce(l.details->>'reason', 'brake') as reason, count(distinct v.id)::int as n, min(v.created_at) as first, max(v.created_at) as last
      from audit_log l join votes v on v.id::text = l.details->>'voteId' join matchups m on m.id = v.matchup_id join rounds r on r.id = m.round_id
      where l.action = 'votes.hold' and v.excluded group by 1, 2 order by 1, 2`,
    final: `select v.choice, count(*)::int as n, count(distinct v.ip_hash)::int as ips, min(v.created_at) as first, max(v.created_at) as last,
        (count(*) filter (where exists (select 1 from audit_log l where l.action = 'votes.hold' and l.details->>'voteId' = v.id::text)))::int as held
      from votes v join matchups m on m.id = v.matchup_id join rounds r on r.id = m.round_id join tournaments t on t.id = r.tournament_id
      where t.slug = 'pizza' and r.number = 6 and v.excluded group by 1`,
    actions: `select actor, action, count(*)::int as n, min(created_at) as first, max(created_at) as last from audit_log where action <> 'votes.hold' group by 1, 2 order by 5`,
    recent: `select created_at, actor, action, left((details - 'voteIds' - 'ipHash')::text, 300) as d from audit_log
      where action <> 'votes.hold' and created_at > '2026-12-21' order by created_at desc limit 40`,
    archive: `select count(*)::int as n, (count(*) filter (where excluded))::int as out from votes_archive`,
  };
  for (const [k, sql] of Object.entries(q)) {
    try {
      const rows = await db.query(sql);
      for (let i = 0; i < Math.max(1, rows.length); i += 10) console.log(`vote-facts ${k} ${JSON.stringify(rows.slice(i, i + 10))}`);
    } catch (e) {
      console.log(`vote-facts ${k} failed ${String(e).slice(0, 200)}`);
    }
  }
}
