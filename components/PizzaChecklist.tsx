"use client";

import { useEffect, useState } from "react";

const KEY = "cltbestof-pizza-tried";

/** Tap the places you have tried. Kept on this phone only. */
export function PizzaChecklist({ places }: { places: { slug: string; name: string; where: string }[] }) {
  const [tried, setTried] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved list only exists in the browser
      if (Array.isArray(saved)) setTried(saved.filter((s) => places.some((p) => p.slug === s)));
    } catch { /* private browsing: the list just starts empty */ }
  }, [places]);
  const toggle = (slug: string) => {
    const next = tried.includes(slug) ? tried.filter((s) => s !== slug) : [...tried, slug];
    setTried(next);
    setSaid("");
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* still works until the page closes */ }
  };
  const share = async () => {
    const text = `I have tried ${tried.length} of ${places.length} of Charlotte's top local pizza spots. How many have you tried?`;
    const url = "https://cltbestof.com/pizza/checklist";
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setSaid("Copied. Paste it anywhere."); }
    } catch { /* they closed the share menu */ }
  };
  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 rounded-2xl bg-chalk px-5 py-3 text-white">
        <p className="display text-2xl" aria-live="polite">{tried.length} of {places.length} tried</p>
        <button type="button" onClick={share} className="btn btn-primary">Share my score</button>
      </div>
      {said ? <p className="font-bold" role="status">{said}</p> : null}
      <ul className="grid gap-3 sm:grid-cols-2">
        {places.map((p) => (
          <li key={p.slug}>
            <label className={`panel flex min-h-16 cursor-pointer items-center gap-4 p-4 ${tried.includes(p.slug) ? "border-accent!" : ""}`}>
              <input type="checkbox" checked={tried.includes(p.slug)} onChange={() => toggle(p.slug)} className="size-6 shrink-0 accent-[#f82d26]" />
              <span className="min-w-0"><span className="display block text-lg">{p.name}</span><span className="block text-sm text-muted">{p.where}</span></span>
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}
