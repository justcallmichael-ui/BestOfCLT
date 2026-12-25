import { getDb } from "@/lib/db";
import { getBracket, type PublicEntrant } from "@/lib/services/bracket";

// Finished contests: the champion card, past winners and how every place finished.

/** Names that came straight from an Instagram handle, written the way people say them. */
const POLISHED: Record<string, string> = {
  jamzpizzeria: "Jamz Pizzeria",
  antiochpizzashopmatthewsnc: "Antioch Pizza Shop",
  giacomos_restaurantclt: "Giacomo's",
  mamaspizzahuntersville: "Mama's Pizza Huntersville",
  eatmariospizza: "Mario's Pizza",
  houseofpizzacharlotte: "House of Pizza",
};

export type Place = { igHandle: string; name: string };
export type Contest = { slug: string; category: string; year: number; champion: Place; runnerUp: Place | null; places: number };
export type FinishGroup = { label: string; note: string; places: Place[] };

const toPlace = (e: PublicEntrant): Place => ({ igHandle: e.igHandle, name: POLISHED[e.igHandle] ?? e.displayName });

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
    champion: { igHandle: r.win_h, name: POLISHED[r.win_h] ?? r.win_n },
    runnerUp: r.lose_h ? { igHandle: r.lose_h, name: POLISHED[r.lose_h] ?? r.lose_n ?? r.lose_h } : null,
    places: Number(r.places),
  }));
}

const ordinal = (n: number) => {
  const t = n % 100;
  return `${n}${t > 10 && t < 14 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th")}`;
};

/** Every place in a finished contest, best finish first. Places knocked out in the same round are tied. */
export async function finishOrder(slug: string): Promise<FinishGroup[]> {
  const bracket = await getBracket(slug);
  const rounds = [...(bracket?.rounds ?? [])].sort((x, y) => y.number - x.number);
  const final = rounds[0]?.matchups[0];
  if (!final?.winnerId) return [];
  const champ = final.a?.id === final.winnerId ? final.a : final.b;
  if (!champ) return [];
  const groups: FinishGroup[] = [{ label: "1st", note: "Champion", places: [toPlace(champ)] }];
  let next = 2;
  for (const r of rounds) {
    const out = r.matchups.flatMap((m) => [m.a, m.b].filter((e): e is PublicEntrant => !!e && !!m.winnerId && e.id !== m.winnerId));
    if (out.length === 0) continue;
    const runnerUp = next === 2;
    groups.push({
      label: out.length > 1 ? `Tied for ${ordinal(next)}` : ordinal(next),
      note: runnerUp ? "Runner up" : `Made it to the ${r.name}`,
      places: out.map(toPlace),
    });
    next += out.length;
  }
  return groups;
}
