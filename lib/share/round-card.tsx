/* The round story card (1080x1920): matchup boxes with seed, name and handle, open space for the
   Instagram link sticker, and a closing line. No vote counts. Rendered by next/og (satori). */
import type { ReactElement } from "react";
import { palette as p, brand } from "@/lib/config";
import { atHandle } from "@/lib/handles";
import { seedLine } from "@/lib/seed";
import type { PublicEntrant } from "@/lib/services/bracket";
import { fmtClock, fmtWeekday, type ShareMatchup } from "@/lib/share/posts";

const NEXT_ROUND: Record<string, string> = {
  "Round of 64": "the Round of 32",
  "Round of 32": "the Sweet 16",
  "Sweet 16": "the Elite 8",
  "Elite 8": "the Final Four",
  "Final Four": "the Championship",
};

export function closingLine(round: string): string {
  const next = NEXT_ROUND[round];
  return next ? `Winner goes to ${next}` : "Winner takes the title";
}

/** Matchups per card: one each for small rounds, two when a round would need too many stories. */
export function cardGroups<T>(matchups: T[]): T[][] {
  const size = matchups.length > 4 ? 2 : 1;
  const out: T[][] = [];
  for (let i = 0; i < matchups.length; i += size) out.push(matchups.slice(i, i + size));
  return out;
}

function Line({ text, size, color, top = 0 }: { text: string; size: number; color: string; top?: number }) {
  return <div style={{ display: "flex", justifyContent: "center", fontSize: size, color, marginTop: top, lineHeight: 1.2 }}>{text}</div>;
}

function fit(text: string, big: number): number {
  return Math.min(big, Math.floor(1500 / Math.max(1, text.length)));
}

function Box({ e, small }: { e: PublicEntrant | null; small: boolean }) {
  const name = e?.displayName ?? "TBD";
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: 980,
        height: small ? 250 : 410,
        borderRadius: 32,
        background: "#ffffff",
        border: "3px solid #D9D4C7",
      }}
    >
      {e?.seed != null ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: small ? 70 : 100,
            height: small ? 70 : 100,
            borderRadius: 100,
            background: p.accent,
            color: "#ffffff",
            fontSize: small ? 36 : 52,
          }}
        >
          {String(seedLine(e.seed))}
        </div>
      ) : null}
      <Line text={name} size={fit(name, small ? 54 : 80)} color={p.text} top={small ? 4 : 24} />
      <Line text={e ? atHandle(e.igHandle) : ""} size={fit(atHandle(e?.igHandle ?? ""), small ? 32 : 44)} color={p.accent} top={small ? 0 : 14} />
    </div>
  );
}

export function RoundCardArt({ matchups }: { matchups: ShareMatchup[] }): ReactElement {
  const first = matchups[0];
  const small = matchups.length > 1;
  const round = first.roundName;
  const region = !small && first.region != null ? `Region ${first.region}` : "";
  const ends = `Voting ends ${fmtWeekday(first.closesAt)} at ${fmtClock(first.closesAt).replace(":00", "")}`;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 1080, height: 1920, background: "#F6F3EB", fontFamily: "Poppins" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 1080, height: 330, background: p.accent }}>
        <Line text={round.toUpperCase()} size={fit(round, 130)} color="#ffffff" />
        {region ? <Line text={region.toUpperCase()} size={52} color="#ffffff" /> : null}
        <Line text={ends.toUpperCase()} size={38} color="#ffffff" top={8} />
      </div>
      {small ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", height: 1170, marginTop: 24 }}>
          {matchups.map((m) => (
            <div key={m.id} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <Box e={m.a} small />
              <Line text="VS" size={36} color={p.accent} />
              <Box e={m.b} small />
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 30 }}>
          <Box e={first.a} small={false} />
          <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", height: 310, paddingTop: 10, fontSize: 70, color: p.accent }}>VS</div>
          <Box e={first.b} small={false} />
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: small ? 10 : 30 }}>
        <Line text="WIN OR GO HOME" size={100} color={p.accent} />
        <Line text={closingLine(round).toUpperCase()} size={fit(closingLine(round), 50)} color={p.text} top={6} />
        <Line text={brand.slogan} size={34} color="#555555" top={10} />
      </div>
    </div>
  );
}
