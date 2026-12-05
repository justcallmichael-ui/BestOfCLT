"use client";

import { useEffect, useRef, useState } from "react";
import { copyText, copyTextNow } from "./CopyButton";

/**
 * Share buttons for voters. On a phone, Share opens the share sheet with the matchup graphic,
 * so Instagram (Story), Messages and other apps are one tap. Facebook opens its own share page.
 * With no matchup the share sheet carries just the link. On a computer the graphic is saved.
 */
export function ShareBar({
  matchupId,
  imageUrl,
  url,
  title,
  text,
  heading = "Share this",
  storyLabel = "Share to your story",
  bare = false,
}: {
  matchupId?: string;
  /** A story graphic to share instead of the matchup one, e.g. the voter's pick. */
  imageUrl?: string;
  url: string;
  title: string;
  text: string;
  heading?: string;
  storyLabel?: string;
  /** Inside another panel: no box and no heading of its own. */
  bare?: boolean;
}) {
  const img = imageUrl ?? (matchupId ? `/api/og/matchup?id=${encodeURIComponent(matchupId)}` : undefined);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [showPic, setShowPic] = useState(false);
  const fileRef = useRef<File | null>(null);

  // Get the picture ready ahead of time so the share sheet opens the instant they tap.
  useEffect(() => {
    fileRef.current = null;
    if (!img) return;
    let alive = true;
    fetch(img)
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => {
        if (alive) fileRef.current = new File([b], "best-of-clt-matchup.png", { type: "image/png" });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [img]);
  const link = () => new URL(url, window.location.origin).toString();
  const fbHref = (() => {
    try {
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(new URL(url, "https://cltbestof.com").toString())}&quote=${encodeURIComponent(text)}`;
    } catch {
      return "https://www.facebook.com/";
    }
  })();

  const linkSteps = "Caption and link copied. Paste the caption in your post. For an Instagram story, add the link as a sticker.";
  const caption = () => `${text} ${link()}`;

  async function onShare() {
    if (busy) return;
    setMsg(null);
    const href = link();
    const file = fileRef.current;
    // Straight to the phone's share sheet: Instagram, Facebook, Messages and the rest are listed there.
    if (file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      copyTextNow(caption());
      setMsg(linkSteps);
      try {
        await navigator.share({ files: [file], title, url: href });
        setMsg(linkSteps);
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    } else if (!img && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url: href });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    // No share sheet here (a computer): show the choices.
    setFallback(true);
  }

  async function onStory() {
    setMsg(null);
    const file = fileRef.current;
    copyTextNow(link());
    setMsg("Link copied. In your story tap the sticker button, pick Link, and paste it.");
    if (file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title, url: link() });
        setMsg("Link copied. In your story tap the sticker button, pick Link, and paste it.");
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await onSave();
    setMsg("Picture saved and link copied. Open Instagram, start a story, add the picture, then add the link sticker.");
    window.location.href = "instagram://story-camera";
  }

  async function onSave() {
    setBusy(true);
    try {
      let file = fileRef.current;
      if (!file && img) {
        const res = await fetch(img);
        if (!res.ok) throw new Error("graphic");
        file = new File([await res.blob()], "best-of-clt-matchup.png", { type: "image/png" });
      }
      if (!file) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setMsg("Picture saved. Post it to your story or feed.");
    } catch {
      setMsg("Could not get the picture. Try again.");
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
      {img ? (
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img}
            alt="Story graphic for this matchup"
            width={90}
            height={160}
            className="h-40 w-[90px] shrink-0 rounded-xl border-2 border-line object-cover"
          />
          <p className="text-sm font-semibold">This picture is made for your story. Tap the button and pick Instagram.</p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {img ? (
          <button type="button" onClick={() => void onStory()} disabled={busy} className="btn btn-primary w-full !py-4 text-xl">
            {storyLabel}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => void onShare()}
          disabled={busy}
          className={img ? "btn btn-ghost w-full" : "btn btn-primary w-full !py-4 text-xl"}
        >
          {img ? "Share somewhere else" : "Share"}
        </button>
        {fallback ? (
          <>
            <a
              href={fbHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                void copyText(caption());
                setMsg("Caption copied. Paste it into your Facebook post.");
              }}
              className="btn btn-ghost"
            >
              Facebook
            </a>
            {img ? (
              <button type="button" onClick={() => void onSave()} disabled={busy} className="btn btn-ghost">
                Save picture
              </button>
            ) : null}
            <button type="button" onClick={() => void onCopy()} className="btn btn-ghost">
              Copy link
            </button>
          </>
        ) : null}
      </div>
      {img ? (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setShowPic((v) => !v);
              void copyText(caption());
            }}
            className="text-left text-sm font-bold text-accent underline"
          >
            {showPic ? "Hide the picture" : "Instagram did not open? Save the picture and post it yourself"}
          </button>
          {showPic ? (
            <div className="flex flex-col gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img}
                alt="Story graphic. Press and hold to save."
                className="mx-auto w-full max-w-[260px] rounded-xl border-2 border-line"
              />
              <a href="instagram://story-camera" className="btn btn-primary w-full">
                Open Instagram story camera
              </a>
              <p className="text-sm">
                Press and hold the picture, then tap Save to Photos (iPhone) or Download image (Android). Open Instagram, start a
                story and pick it from your photos. The caption and link are copied. Add the link with the sticker button.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
      <p aria-live="polite" className="text-sm text-muted">
        {msg ?? "Tap Share, then your phone asks where to send it."}
      </p>
    </section>
  );
}
