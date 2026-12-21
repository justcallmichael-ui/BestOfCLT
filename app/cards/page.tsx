import type { Metadata } from "next";
import { CopyButton } from "@/components/share/CopyButton";
import { ImageCard } from "@/components/share/ImageCard";
import { getDb } from "@/lib/db";
import { isNoIg } from "@/lib/handles";
import { advanceDueRounds } from "@/lib/services/bracket";
import { loadShareMatchups, siteHost, type ShareMatchup } from "@/lib/share/posts";
import { cardGroups } from "@/lib/share/round-card";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Story cards | CLT Best Of" };

const tagsFor = (group: ShareMatchup[]) =>
  group
    .flatMap((m) => [m.a, m.b])
    .flatMap((e) => (e && !isNoIg(e.igHandle) ? [`@${e.igHandle}`] : []))
    .join(" ");

function postingMessage(groups: ShareMatchup[][]): string {
  const n = groups.length;
  return [
    `Save the ${n} story card images on ${siteHost()}/cards and post them as ${n} separate stories on BOTH @cltbestof and @cltbeat. On every story, put a link sticker to ${siteHost()}/vote in the blank space.`,
    ...groups.map((g, i) => `Story ${i + 1}, mention:\n${tagsFor(g)}`),
  ].join("\n\n");
}

export default async function CardsPage() {
  // Make sure a round that just ended has moved on before picking the cards.
  await advanceDueRounds(new Date()).catch((e) => console.error("advanceDueRounds failed", e));
  const tournaments = await getDb().query<{ id: string; slug: string; name: string }>(
    "select id, slug, name from tournaments where status = 'bracket' order by created_at desc",
  );
  const contests = [];
  for (const t of tournaments) {
    const open = (await loadShareMatchups(t.id)).filter((m) => m.status === "open" && m.a && m.b);
    if (open.length) contests.push({ ...t, groups: cardGroups(open), round: open[0].roundName });
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
      <div className="space-y-2">
        <h1 className="display text-4xl">Story cards</h1>
        <p className="text-lg text-muted">
          Tap Download on your matchup, post the image to your Instagram story, and add a link sticker to{" "}
          {siteHost()}/vote. New cards appear here when each round starts.
        </p>
      </div>
      {contests.length === 0 && <p className="text-lg">No matchups are open right now.</p>}
      {contests.map((c) => (
        <section key={c.id} className="space-y-4">
          <h2 className="display text-2xl">
            {c.name}: {c.round}
          </h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {c.groups.map((g, i) => (
              <ImageCard
                key={g[0].id}
                src={`/api/og/card?m=${g.map((m) => m.id).join(",")}`}
                fileName={`${c.slug}-${c.round.toLowerCase().replace(/ /g, "-")}-${i + 1}.png`}
                label={g.map((m) => `${m.a!.displayName} vs ${m.b!.displayName}`).join(" and ")}
                ratio={1080 / 1920}
                priority={i < 4}
              />
            ))}
          </div>
          <details className="rounded-lg border border-neutral-200 p-3">
            <summary className="min-h-11 cursor-pointer py-2 font-semibold">Posting message with tags</summary>
            <pre className="whitespace-pre-wrap break-words py-3 font-sans text-sm">{postingMessage(c.groups)}</pre>
            <CopyButton text={postingMessage(c.groups)} label="Copy message" />
          </details>
        </section>
      ))}
    </main>
  );
}
