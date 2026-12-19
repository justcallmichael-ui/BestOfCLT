"use client";

import { useState } from "react";

/** Shows the story graphic itself, with Copy image and Download under it. */
export function StoryGraphic({ entrantId, filename, name }: { entrantId: string; filename: string; name: string }) {
  const src = `/api/og/entrant?id=${encodeURIComponent(entrantId)}`;
  const [msg, setMsg] = useState<string | null>(null);

  async function copyImage() {
    setMsg(null);
    try {
      const blob = await (await fetch(src)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setMsg("Image copied. Open Instagram, start a story, and paste it.");
    } catch {
      setMsg("Could not copy. Press and hold the picture, then tap Copy or Save.");
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Story graphic: vote for ${name}`}
        width={1080}
        height={1920}
        className="w-full max-w-[300px] rounded-2xl border-2 border-line"
      />
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => void copyImage()} className="btn btn-primary">
          Copy image
        </button>
        <a href={src} download={filename} className="btn btn-ghost">
          Download image
        </a>
      </div>
      {msg ? (
        <p aria-live="polite" className="max-w-xs text-center text-sm text-muted">
          {msg}
        </p>
      ) : null}
    </div>
  );
}
