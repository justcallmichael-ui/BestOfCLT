import Link from "next/link";
import type { Contest } from "@/lib/services/contests";

const EMOJI: Record<string, string> = { Pizza: "🍕", Burgers: "🍔", Tacos: "🌮", BBQ: "🍖", Brunch: "🍳" };

/** One card per finished contest. Each opens the full list of how every place finished. */
export function WinnerCards({ contests }: { contests: Contest[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {contests.map((c) => (
        <li key={c.slug}>
          <Link href={`/winners/${encodeURIComponent(c.slug)}`} className="panel flex items-center gap-4 p-5 hover:bg-panel-2">
            <span aria-hidden="true" className="text-5xl">{EMOJI[c.category] ?? "🏆"}</span>
            <span>
              <span className="display block text-xl">Best {c.category} {c.year}</span>
              <span className="block text-muted">
                <strong className="text-accent">{c.champion.name}</strong>
                {c.runnerUp ? `, runner up ${c.runnerUp.name}` : ""}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
