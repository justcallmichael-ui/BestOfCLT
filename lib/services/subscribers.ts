import { getDb, type Db } from "@/lib/db";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function cleanEmail(raw: string): string | null {
  const e = raw.trim().toLowerCase();
  return e.length <= 254 && EMAIL.test(e) ? e : null;
}

let ensured = false;

/** Creates the table on first use so no separate migration step is needed. */
async function ensureTable(db: Db): Promise<void> {
  if (ensured) return;
  await db.query(
    `create table if not exists email_signups (
       id bigserial primary key,
       email text not null unique,
       source text not null default 'site',
       ip_hash text,
       created_at timestamptz not null default now()
     )`,
  );
  ensured = true;
}

export type SubscribeResult = "ok" | "bad_email" | "rate_limited";

export async function subscribe(rawEmail: string, source: string, ipHash: string): Promise<SubscribeResult> {
  const email = cleanEmail(rawEmail);
  if (!email) return "bad_email";
  const db = getDb();
  await ensureTable(db);
  const [recent] = await db.query<{ n: number | string }>(
    `select count(*) as n from email_signups where ip_hash = $1 and created_at > now() - interval '1 hour'`,
    [ipHash],
  );
  if (Number(recent?.n ?? 0) >= 10) return "rate_limited";
  await db.query(
    `insert into email_signups (email, source, ip_hash) values ($1, $2, $3) on conflict (email) do nothing`,
    [email, source.slice(0, 40), ipHash],
  );
  return "ok";
}

export async function listSubscribers(): Promise<{ email: string; source: string; created_at: string }[]> {
  const db = getDb();
  await ensureTable(db);
  return db.query(`select email, source, created_at from email_signups order by created_at desc`);
}
