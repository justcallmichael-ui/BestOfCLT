import { getDb } from "@/lib/db";
import { placeByHandle } from "@/lib/places";
import { getBracket, type PublicEntrant } from "@/lib/services/bracket";

// Finished contests: the champion card, past winners and how every place finished.

export type Place = { igHandle: string; name: string };
export type Contest = { slug: string; category: string; year: number; closedAt: string; champion: Place; runnerUp: Place | null; places: number };
export type FinishGroup = { label: string; note: string; places: Place[] };

const toPlace = (e: PublicEntrant): Place => ({ igHandle: e.igHandle, name: placeByHandle(e.igHandle)?.name ?? e.displayName });

export async function finishedContests(): Promise<Contest[]> {
  const rows = await getDb().query<{
    slug: string; category: string; closed: Date | string; places: number;
    win_h: string; win_n: string; lose_h: string | null; lose_n: string | null;
  }>(
    `select t.slug, t.category, m.closes_at as closed, w.ig_handle as win_h, w.display_name as win_n,
            l.ig_handle as lose_h, l.display_name as lose_n,
            (select count(distinct x.id)::int from rounds r1 join matchups m1 on m1.round_id = r1.id
               cross join lateral (values (m1.entrant_a_id), (m1.entrant_b_id)) as x(id)
             where r1.tournament_id = t.id and x.id is not null) as places
     from tournaments t
     join rounds r on r.tournament_id = t.id and r.number = (select max(number) from rounds where tournament_id = t.id)
     join matchups m on m.round_id = r.id and m.winner_id is not null
     join entrants w on w.id = m.winner_id
     left join entrants l on l.id = case when m.winner_id = m.entrant_a_id then m.entrant_b_id else m.entrant_a_id end
     where t.status = 'complete' and t.slug not like 'practice%' -- the test run is not a real winner
     order by m.closes_at desc`,
  );
  return rows.map((r) => ({
    slug: r.slug,
    category: r.category.charAt(0).toUpperCase() + r.category.slice(1),
    year: new Date(r.closed).getUTCFullYear(),
    closedAt: new Date(r.closed).toISOString(),
    champion: { igHandle: r.win_h, name: placeByHandle(r.win_h)?.name ?? r.win_n },
    runnerUp: r.lose_h ? { igHandle: r.lose_h, name: placeByHandle(r.lose_h)?.name ?? r.lose_n ?? r.lose_h } : null,
    places: Number(r.places),
  }));
}

/** Every place in a finished contest, best finish first, grouped by the furthest round each one reached. */
export async function finishOrder(slug: string): Promise<FinishGroup[]> {
  const bracket = await getBracket(slug);
  const rounds = [...(bracket?.rounds ?? [])].sort((x, y) => y.number - x.number);
  const final = rounds[0]?.matchups[0];
  if (!final?.winnerId) return [];
  const champ = final.a?.id === final.winnerId ? final.a : final.b;
  if (!champ) return [];
  const groups: FinishGroup[] = [{ label: "1st Place", note: "Champion", places: [toPlace(champ)] }];
  for (const r of rounds) {
    const out = r.matchups.flatMap((m) => [m.a, m.b].filter((e): e is PublicEntrant => !!e && !!m.winnerId && e.id !== m.winnerId));
    if (out.length === 0) continue;
    const places = out.map(toPlace).sort((x, y) => x.name.localeCompare(y.name));
    if (r === rounds[0]) groups.push({ label: "2nd Place", note: "Runner up", places });
    else groups.push({ label: r.name.replace("Round of", "Top"), note: `Also made the ${r.name.replace("Round of", "Top")}`, places });
  }
  return groups;
}

export type Game = { round: string; won: boolean; opponent: Place };

/** One place's run through the bracket, first round first. */
export async function runOf(slug: string, handle: string): Promise<Game[]> {
  const bracket = await getBracket(slug);
  const games: Game[] = [];
  for (const r of [...(bracket?.rounds ?? [])].sort((x, y) => x.number - y.number)) {
    for (const m of r.matchups) {
      if (!m.a || !m.b || !m.winnerId) continue;
      const me = m.a.igHandle === handle ? m.a : m.b.igHandle === handle ? m.b : null;
      if (me) games.push({ round: r.name, won: m.winnerId === me.id, opponent: toPlace(me === m.a ? m.b : m.a) });
    }
  }
  return games;
}
