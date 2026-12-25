import type { Metadata } from "next";
import { SiteNav } from "@/components/NavBar";

export const metadata: Metadata = {
  title: "Sponsor or contact us",
  description:
    "Put your business in front of Charlotte's biggest food vote. See the numbers, the sponsor options and how to get in touch.",
};

const STATS = [
  { value: "26,825", label: "votes cast in our first contest by Dec 20" },
  { value: "74", label: "local restaurants nominated, 64 made the bracket" },
  { value: "23,000+", label: "visitors since the contest opened on Dec 10" },
  { value: "3,076", label: "visitors on the busiest day, Dec 12" },
];

const OPTIONS = [
  {
    title: "Round sponsor",
    body: "Your business is named as the presenting sponsor of the Elite 8, the Final Four or the Championship. Your name and logo go on every Instagram story card and carousel for that round, and you get a thank you in the post that announces the winners.",
  },
  {
    title: "Title sponsor, next contest",
    body: "Your business is the \"presented by\" sponsor for a whole contest, from nominations to the champion. A new Best Of food contest starts every two weeks. Your name and logo go on every card and post.",
  },
  {
    title: "Custom",
    body: "Tell us what you want. For example, a dedicated Instagram story or post about your business on the Best of CLT Instagram account, shown to the same audience that is voting.",
  },
];

export default function SponsorsPage() {
  return (
    <>
    <SiteNav />
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <p className="display text-sm tracking-wide text-accent">Part of the CLT Beat network</p>
        <h1 className="display text-4xl md:text-5xl">Put your business in front of Charlotte&apos;s biggest food vote.</h1>
        <p className="text-lg text-muted">
          Best of CLT is a March Madness style bracket where Charlotte votes for its favorite local restaurants, one head
          to head matchup at a time. Our first contest, Charlotte pizza, finished on Christmas Day 2026. Voting is free and takes one
          tap or swipe.
        </p>
      </header>

      <section aria-label="Numbers so far" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="panel flex flex-col gap-1 p-4">
            <span className="display text-3xl text-accent">{s.value}</span>
            <span className="text-sm text-muted">{s.label}</span>
          </div>
        ))}
        <p className="col-span-2 text-xs text-muted md:col-span-4">
          As of Dec 20, 2026. Source: Cloudflare site analytics and the contest database. Visitors are each day&apos;s
          unique visitors added up from Dec 10, so a person who returns on another day is counted again.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="display text-2xl">Three ways to sponsor</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {OPTIONS.map((o) => (
            <div key={o.title} className="panel flex flex-col gap-2 p-4">
              <h3 className="display text-lg">{o.title}</h3>
              <p className="text-sm text-muted">{o.body}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="panel p-4 text-sm">
        <strong>Fair play:</strong> sponsors never affect seeding, matchups or votes. Every sponsor mention is labeled
        &quot;Sponsored.&quot; Restaurants competing in a live bracket cannot sponsor that contest.
      </p>

      <p>
        <a href="/Best-of-CLT-Sponsor-Sheet.pdf" className="btn btn-ghost" target="_blank" rel="noopener">
          Download the sponsor sheet (PDF)
        </a>
      </p>

      <section id="contact" className="flex flex-col gap-3">
        <h2 className="display text-2xl">Contact us</h2>
        <p className="text-muted">
          Sponsorship questions, restaurant questions or anything else. Send a message and Michael will email you back.
        </p>
        <form method="POST" action="https://contact.cltbestof.com/" className="panel flex flex-col gap-3 p-4">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Name
            <input className="field" name="name" required maxLength={100} autoComplete="name" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Email
            <input className="field" name="email" type="email" required maxLength={200} autoComplete="email" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            <span>
              Phone number <span className="font-normal text-muted">(optional)</span>
            </span>
            <input className="field" name="phone" type="tel" maxLength={40} autoComplete="tel" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Message
            <textarea
              className="field min-h-36 py-3"
              name="message"
              required
              maxLength={3000}
              defaultValue=""
            />
          </label>
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
            <label>
              Leave this empty
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <button type="submit" className="btn btn-primary">
            Send
          </button>
        </form>
      </section>
    </div>
    </>
  );
}
