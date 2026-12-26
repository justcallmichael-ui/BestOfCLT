/* The badge each restaurant gets for how far it went. No vote counts. Rendered by next/og (satori). */
import type { ReactElement } from "react";
import { LOGO_PNG_BASE64 } from "@/lib/brand-logo";
import { palette as p } from "@/lib/config";

export const BADGE_FILES = {
  "post.png": { width: 1080, height: 1350 },
  "story.png": { width: 1080, height: 1920 },
  "website.png": { width: 600, height: 600 },
} as const;
export type BadgeFile = keyof typeof BADGE_FILES;

const GOLD = "#E5B11C";
const LOGO = `data:image/png;base64,${LOGO_PNG_BASE64}`;

/** Biggest size that keeps the text on one line. */
const fit = (text: string, big: number, width: number) => Math.min(big, Math.floor(width / (Math.max(1, text.length) * 0.64)));

export function BadgeArt({ name, handle, result, rank, file }: { name: string; handle: string; result: string; rank: number; file: BadgeFile }): ReactElement {
  const { width, height } = BADGE_FILES[file];
  const web = file === "website.png";
  const k = web ? 0.63 : 1;
  const px = (n: number) => Math.round(n * k);
  const champ = rank === 0;
  const bg = champ ? p.text : p.background;
  const ink = champ ? "#ffffff" : p.text;
  const edge = champ ? GOLD : p.accent;
  const inner = width - px(200);
  const line = (text: string, size: number, color: string, top = 0) => (
    <div style={{ display: "flex", justifyContent: "center", whiteSpace: "nowrap", fontSize: size, color, marginTop: top, lineHeight: 1.15 }}>{text}</div>
  );
  return (
    <div style={{ display: "flex", width, height, background: bg, padding: px(36), fontFamily: "Poppins" }}>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", border: `${px(14)}px solid ${edge}`, borderRadius: px(56) }}>
        {/* The logo has black lettering, so on the black card it sits on tan. */}
        <div style={{ display: "flex", padding: px(champ ? 26 : 0), borderRadius: px(48), background: p.background }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt="" width={px(web ? 300 : 374)} height={px(web ? 288 : 360)} />
        </div>
        {line("VOTED", px(web ? 46 : 54), ink, px(web ? 14 : 36))}
        <div style={{ display: "flex", padding: `${px(8)}px ${px(56)}px`, marginTop: px(10), borderRadius: px(200), background: champ ? GOLD : p.accent }}>
          {line(result.toUpperCase(), px(web ? 96 : 112), champ ? p.text : "#ffffff")}
        </div>
        {line("BEST PIZZA IN CHARLOTTE", px(56), ink, px(26))}
        {line("2026", px(web ? 64 : 80), edge)}
        {web ? null : line(name, fit(name, 120, inner), ink, 40)}
        {web ? null : line(`@${handle}`, fit(`@${handle}`, 44, inner), champ ? GOLD : p.accent, 8)}
        {line("cltbestof.com", px(web ? 40 : 38), ink, px(web ? 14 : 44))}
      </div>
    </div>
  );
}
