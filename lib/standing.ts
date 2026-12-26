import { cache } from "react";
import { placeByHandle } from "@/lib/places";
import { finishOrder } from "@/lib/services/contests";

export const PIZZA = "pizza";
/** How far each restaurant got in the pizza contest, by its page address, best finish first. */
export const pizzaStandings = cache(async () => {
  const out = new Map<string, { rank: number; text: string }>();
  (await finishOrder(PIZZA)).forEach((g, rank) => {
    const text = rank === 0 ? "Champion" : rank === 1 ? "Runner up" : g.label;
    for (const p of g.places) {
      const slug = placeByHandle(p.igHandle)?.slug;
      if (slug && !out.has(slug)) out.set(slug, { rank, text });
    }
  });
  return out;
});
