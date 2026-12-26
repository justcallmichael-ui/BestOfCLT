import type { Metadata } from "next";
import { SiteNav } from "@/components/NavBar";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: `${SITE}/pizza-2026-voting` },
  title: "Our First Pizza Contest, 2026: The Voting",
  description: "The fake votes in the first CLT Best Of pizza contest, December 2026, what we did about them, and how the final result holds up.",
};

const FOUND = [
  "The Elite 8 was hit by automated voting. We threw out all 14,306 votes and started that round over on December 22.",
  "In the new Elite 8, 1,436 of 4,341 votes did not count. They included votes from outside the US, bots, and people voting over and over.",
  "In the Championship, 86 of 961 votes did not count. They included bot votes and people switching browsers to vote again.",
];
const DID = [
  "Blocked voting from outside the US. That stopped more than 4,000 tries, mostly from Nigeria, Canada and Italy.",
  "Blocked many VPNs and other connections that hide where a voter is.",
  "Limited each phone or computer to one vote per matchup in the last two rounds.",
  "Added a check that holds votes when one computer votes from many connections.",
];

function Numbered({ items }: { items: string[] }) {
  return (
    <ol className="flex flex-col gap-4">
      {items.map((t, i) => (
        <li key={t} className="flex gap-3">
          <span className="display w-7 shrink-0 text-2xl leading-7 text-accent">{i + 1}.</span>
          <p>{t}</p>
        </li>
      ))}
    </ol>
  );
}

export default function Pizza2026VotingPage() {
  return (
    <>
      <SiteNav />
      <article className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-8 text-lg">
        <header className="flex flex-col gap-4">
          <p className="display text-accent">December 2026</p>
          <h1 className="display text-4xl md:text-5xl">Our first pizza contest: how the voting went</h1>
          <p>The 2026 pizza contest was our very first CLT Best Of contest. We started it because we thought it would be fun, and because we want to help small businesses in Charlotte.</p>
          <p>We did not expect nasty emails and DMs accusing us of cheating. So here is exactly what happened.</p>
        </header>
        <section className="flex flex-col gap-3">
          <h2 className="display text-2xl">No sign in means people will try to cheat</h2>
          <p>
            We want anyone to be able to vote without registering or signing in. The downside is that it opens the door to
            fake votes. We got a lot of them.
          </p>
        </section>
        <section className="panel flex flex-col gap-4 p-5">
          <h2 className="display text-2xl">What we found</h2>
          <Numbered items={FOUND} />
        </section>
        <section className="panel flex flex-col gap-4 p-5">
          <h2 className="display text-2xl">What we did</h2>
          <Numbered items={DID} />
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="display text-2xl">Did we catch everything?</h2>
          <p>
            No. We had fewer protections in the first three rounds, and some fake votes probably counted. Some real votes may
            have been held by mistake. We did the best we could.
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="display text-2xl">Did it change the winner?</h2>
          <p>
            Lorenzo&apos;s won 447 to 428. If you count every Championship vote, even the ones we took out, Lorenzo&apos;s
            still wins 488 to 473.
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <p>We are not accusing any restaurant. We do not know who was behind the fake votes.</p>
          <p className="font-bold">Thank you to everyone who voted fairly. Now go support a local pizza spot.</p>
        </section>
      </article>
    </>
  );
}
