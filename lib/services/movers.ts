import { getDb, type Db } from "@/lib/db";

export type Mover = {
  id: string;
  handle: string;
  name: string;
  /** Upvotes now. */
  upvotes: number;
  /** Upvotes gained inside the window. */
  gained: number;
  rankNow: number;
  /** Rank at the start of the window, or null if the place was nominated during the window. */
  rankBefore: number | null;
  /** Spots climbed (positive) or dropped (negative). Null for places new in the window. */
  change: number | null;
};

type Row = {
  id: string;
  ig_handle: string;
  display_name: string;
  upvote_count: number;
  first_nominated_at: unknown;
  gained: number | string;
};

/**
 * Standings now and at `now - hours`, for approved places, using the upvote timestamps.
 * Ranking matches the public list: upvotes, then earliest nominated, then id.
 */
export async function getMovers(tournamentId: string, hours: number, now: Date = new Date(), dbArg?: Db): Promise<Mover[]> {
  const db = dbArg ?? getDb();
  const since = new Date(now.getTime() - hours * 3600_000);
  const rows = await db.query<Row>(
    `select e.id, e.ig_handle, e.display_name, e.upvote_count, e.first_nominated_at,
            coalesce(g.gained, 0) as gained
     from entrants e
     left join (
       select u.entrant_id, count(*) as gained from upvotes u
       join entrants x on x.id = u.entrant_id
       where x.tournament_id = $1 and u.created_at > $2::timestamptz
       group by u.entrant_id
     ) g on g.entrant_id = e.id
     where e.tournament_id = $1 and e.status = 'approved'`,
    [tournamentId, since.toISOString()],
  );

  const ms = (v: unknown) => new Date(v as string | Date).getTime();
  const base = rows.map((r) => {
    const upvotes = Number(r.upvote_count);
    const gained = Math.min(upvotes, Number(r.gained));
    return {
      id: r.id,
      handle: r.ig_handle,
      name: r.display_name,
      upvotes,
      gained,
      before: upvotes - gained,
      nominatedMs: ms(r.first_nominated_at),
      isNew: ms(r.first_nominated_at) > since.getTime(),
    };
  });

  const tie = (a: (typeof base)[number], b: (typeof base)[number]) => a.nominatedMs - b.nominatedMs || (a.id < b.id ? -1 : 1);
  const nowOrder = [...base].sort((a, b) => b.upvotes - a.upvotes || tie(a, b));
  const beforeOrder = base.filter((x) => !x.isNew).sort((a, b) => b.before - a.before || tie(a, b));
  const rankBefore = new Map(beforeOrder.map((x, i) => [x.id, i + 1]));

  return nowOrder.map((x, i) => {
    const rb = rankBefore.get(x.id) ?? null;
    return {
      id: x.id,
      handle: x.handle,
      name: x.name,
      upvotes: x.upvotes,
      gained: x.gained,
      rankNow: i + 1,
      rankBefore: rb,
      change: rb === null ? null : rb - (i + 1),
    };
  });
}
