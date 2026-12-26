import { ImageResponse } from "next/og";
import { POPPINS_BOLD_BASE64 } from "@/lib/share/card-font";
import { finishedContests } from "@/lib/services/contests";

export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "The CLT Best Of champion, voted by Charlotte";

/** The picture that shows when someone shares the winners page. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = (await finishedContests()).find((x) => x.slug === slug);
  const row = { display: "flex", justifyContent: "center" } as const;
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#161412", color: "#fff", border: "16px solid #E5B11C", fontFamily: "Poppins" }}>
        <div style={{ ...row, fontSize: 48, color: "#E5B11C" }}>{c ? `CHARLOTTE'S BEST ${c.category.toUpperCase()} ${c.year}` : "CLT BEST OF"}</div>
        <div style={{ ...row, fontSize: c && c.champion.name.length > 14 ? 90 : 160, lineHeight: 1.2 }}>{c?.champion.name ?? "Winners"}</div>
        <div style={{ ...row, fontSize: 40 }}>{c ? `See the full Top ${c.places}` : ""}</div>
        <div style={{ ...row, fontSize: 36, marginTop: 34, padding: "10px 34px", background: "#f82d26", borderRadius: 60 }}>cltbestof.com</div>
      </div>
    ),
    { ...size, fonts: [{ name: "Poppins", data: Buffer.from(POPPINS_BOLD_BASE64, "base64"), weight: 700 }] },
  );
}
