"use client";

import { useTournament } from "@/lib/client/hooks";
import { NavBar, SiteNav } from "./NavBar";

export function TournamentNav({ slug, initialStatus }: { slug: string; initialStatus?: string | null }) {
  // The server provides the phase, so the tab set is right on first paint. Only fetch as a fallback.
  const { data } = useTournament(slug, { enabled: !initialStatus });
  const base = `/t/${encodeURIComponent(slug)}`;
  // Nominations are over once the bracket starts, so the tab only shows before that.
  const phase = initialStatus ?? data?.tournament.status;
  if (phase === "complete") return <SiteNav />;
  const showNominate = phase === "nominations" || phase === "draft";
  // Until the phase is known, keep the Nominate slot in place (invisible) so nothing shifts.
  const pending = !phase;
  return (
    <NavBar
      items={[
        { href: base, label: "Home", match: "/" },
        ...(showNominate || pending ? [{ href: `${base}/nominate`, label: "Nominate", hidden: pending }] : []),
        { href: `${base}/vote`, label: "Vote" },
        { href: `${base}/bracket`, label: "Bracket" },
        { href: `${base}/how-it-works`, label: "How it works" },
      ]}
    />
  );
}
