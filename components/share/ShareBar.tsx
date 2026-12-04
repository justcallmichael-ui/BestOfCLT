"use client";

import { useState } from "react";
import { copyText } from "./CopyButton";

/**
 * Share buttons for voters. On a phone, Share opens the share sheet with the matchup graphic,
 * so Instagram (Story), Messages and other apps are one tap. Facebook opens its own share page.
 * With no matchup the share sheet carries just the link. On a computer the graphic is saved.
 */
export function ShareBar({
  matchupId,
  url,
  title,
  text,
  heading = "Know someone who should vote?",
  bare = false,
}: {
  matchupId?: string;
  url: string;
  title: string;
  text: string;
  heading?: string;
  /** Inside another panel: no box and no heading of its own. */
  bare?: boolean;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const link = () => new URL(url, window.location.origin).toString();
  const fbHref = (() => {
    try {
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(new URL(url, "https://cltbestof.com").toString())}`;
    } catch {
      return "https://www.facebook.com/";
    }
  })();

  const linkSteps = "Link copied. In an Instagram story tap the sticker button, pick Link, and paste it.";

  async function onShare() {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    const href = link();
    try {
      if (matchupId) {
        // Copy first, while the tap still counts. Instagram needs the link added by hand as a sticker.
        const copied = await copyText(href);
        const steps = copied ? linkSteps : "In an Instagram story tap the sticker button, pick Link, and add the page link.";
        const res = await fetch(`/api/og/matchup?id=${encodeURIComponent(matchupId)}`);
        if (!res.ok) throw new Error("graphic");
        const blob = await res.blob();
        const file = new File([blob], "best-of-clt-matchup.png", { type: "image/png" });
        if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title, text, url: href });
            setMsg(steps);
            return;
          } catch (e) {
            if (e instanceof DOMException && e.name === "AbortError") return;
          }
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setMsg(`Saved. Open Instagram, start a story and add this picture. ${steps}`);
        return;
      }
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title, text, url: href });
          return;
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return;
        }
      }
      setMsg((await copyText(href)) ? "Link copied. Paste it anywhere to share." : "Could not copy the link. Press and hold the page address to copy it.");
    } catch {
      setMsg("Could not get it ready. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onCopy() {
    setMsg((await copyText(link())) ? "Link copied. Paste it anywhere to share." : "Could not copy the link. Press and hold the page address to copy it.");
  }

  return (
    <section className={bare ? "flex flex-col gap-3" : "panel flex flex-col gap-3 p-4"} aria-label={heading}>
      {bare ? null : <h2 className="display text-2xl">{heading}</h2>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void onShare()} disabled={busy} className="btn btn-primary">
          {busy ? "Getting it ready..." : matchupId ? "Share to story or anywhere" : "Share"}
        </button>
        <a href={fbHref} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
          Facebook
        </a>
        <button type="button" onClick={() => void onCopy()} className="btn btn-ghost">
          Copy link
        </button>
      </div>
      <p aria-live="polite" className="text-sm text-muted">
        {msg ?? "Send this matchup to friends so they can vote too."}
      </p>
    </section>
  );
}
