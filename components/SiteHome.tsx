import Link from "next/link";
import { isNoIg } from "@/lib/handles";
import type { Contest } from "@/lib/services/contests";
import { NEXT_OPTIONS } from "@/lib/services/next-contest";
import { NextContest } from "./NextContest";
import { WinnerCards } from "./WinnerCards";

/** The front page between contests: the champion, the pick for what is next, past winners and sponsors. */
export function SiteHome({ contests }: { contests: Contest[] }) {
  const latest = contests[0];
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-9 px-4 py-6">
      <section className="flex flex-col items-center gap-3 rounded-3xl border-4 border-[#E5B11C] bg-chalk px-5 py-9 text-center text-white">
        <p className="display text-sm tracking-[0.18em] text-[#E5B11C]">CHARLOTTE&apos;S BEST {latest.category.toUpperCase()} {latest.year}</p>
        <h1 className="display text-6xl md:text-7xl">{latest.champion.name}</h1>
        {isNoIg(latest.champion.igHandle) ? null : (
          <a
            href={`https://www.instagram.com/${encodeURIComponent(latest.champion.igHandle)}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-lg font-bold text-white underline underline-offset-4"
          >
            @{latest.champion.igHandle}
          </a>
        )}
        <p className="text-lg text-white/85">Voted number 1 out of {latest.places} Charlotte area {latest.category.toLowerCase()} spots</p>
        <Link href={`/winners/${encodeURIComponent(latest.slug)}`} className="btn btn-primary">
          See the full Top {latest.places}
        </Link>
      </section>

      {latest.slug === "pizza" ? (
        <section className="panel flex flex-col items-center justify-between gap-4 p-6 text-center md:flex-row md:text-left">
          <div>
            <h2 className="display text-3xl">Want pizza tonight?</h2>
            <p className="text-muted">Pick your side of town and we will pick the pizza spot.</p>
          </div>
          <Link href="/pizza" className="btn btn-primary shrink-0">Find pizza near you</Link>
        </section>
      ) : null}

      <section id="next" className="flex scroll-mt-4 flex-col gap-3">
        <div>
          <h2 className="display text-3xl">What should we vote on next?</h2>
          <p className="text-muted">Tap your pick. The one with the most votes is the next contest.</p>
        </div>
        <NextContest options={NEXT_OPTIONS} />
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="display text-3xl">Past winners</h2>
          <p className="text-muted">Every CLT Best Of champion stays here.</p>
        </div>
        <WinnerCards contests={contests} />
      </section>

      <section className="flex flex-col items-center justify-between gap-4 rounded-3xl bg-accent p-7 text-center text-white md:flex-row md:text-left">
        <div>
          <h2 className="display text-3xl">Sponsor the next contest</h2>
          <p>Put your name and logo in front of everyone who votes.</p>
        </div>
        <Link href="/sponsors" className="btn shrink-0 bg-white text-chalk">See the options</Link>
      </section>
    </div>
  );
}
