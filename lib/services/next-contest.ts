import { getDb, type Db } from "@/lib/db";

/** What people can pick for the next contest. Change this list to change the buttons. */
export const NEXT_OPTIONS = ["Burgers", "Tacos", "BBQ", "Brunch"] as const;
/** One home or office can hold several people, so this is a cap, not one per connection. */
const PER_IP = 3;

export type Tally = { choice: string; votes: number }[];

// The live database has no migration step on deploy, so the first use creates the table.
let ready = false;
async function ensure(db: Db): Promise<void> {
  if (ready) return;
  await db.query(
    `create table if not exists next_contest_votes (voter_id uuid primary key references voters(id) on delete cascade,
       choice text not null, ip_hash text not null, created_at timestamptz not null default now())`,
  );
  await db.query(`alter table next_contest_votes enable row level security`);
  ready = true;
}

async function count(db: Db): Promise<Tally> {
  const rows = await db.query<{ choice: string; n: number }>(`select choice, count(*)::int as n from next_contest_votes group by choice`);
  return NEXT_OPTIONS.map((choice) => ({ choice, votes: Number(rows.find((r) => r.choice === choice)?.n ?? 0) }));
}

export async function nextTally(voterId?: string): Promise<{ tally: Tally; mine: string | null }> {
  const db = getDb();
  await ensure(db);
  const mine = voterId ? await db.query<{ choice: string }>(`select choice from next_contest_votes where voter_id = $1`, [voterId]) : [];
  return { tally: await count(db), mine: mine[0]?.choice ?? null };
}

/** One pick per person. Tapping another one moves the pick. */
export async function pickNext(input: { choice: string; voterId: string; ipHash: string }): Promise<{ kind: "ok"; tally: Tally } | { kind: "limited" }> {
  const db = getDb();
  await ensure(db);
  const [n] = await db.query<{ ip: number; device: number }>(
    `select count(*)::int as ip,
       (count(*) filter (where coalesce(vo.fingerprint_hash, '') = coalesce((select fingerprint_hash from voters where id = $2), '')))::int as device
     from next_contest_votes v join voters vo on vo.id = v.voter_id where v.ip_hash = $1 and v.voter_id <> $2`,
    [input.ipHash, input.voterId],
  );
  if (Number(n.ip) >= PER_IP || Number(n.device) >= 1) return { kind: "limited" };
  await db.query(
    `insert into next_contest_votes (voter_id, choice, ip_hash) values ($1, $2, $3)
     on conflict (voter_id) do update set choice = excluded.choice`,
    [input.voterId, input.choice, input.ipHash],
  );
  return { kind: "ok", tally: await count(db) };
}
