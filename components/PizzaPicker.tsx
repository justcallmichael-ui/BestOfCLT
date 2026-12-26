"use client";

import Link from "next/link";
import { useState } from "react";

export type PickSpot = { slug: string; name: string; label: string; area: string; note: string; map: string };

/** Choose a side of town, get one pizza spot. */
export function PizzaPicker({ spots, areas }: { spots: PickSpot[]; areas: { slug: string; name: string }[] }) {
  const [area, setArea] = useState("");
  const [pick, setPick] = useState<PickSpot | null>(null);
  const go = () => {
    const pool = spots.filter((s) => !area || s.area === area);
    const fresh = pool.filter((s) => s.map !== pick?.map);
    const from = fresh.length ? fresh : pool;
    setPick(from[Math.floor(Math.random() * from.length)]);
  };
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-4 border-[#E5B11C] bg-chalk p-6 text-white">
      <h2 className="display text-3xl">Can&apos;t decide? We will pick.</h2>
      <label className="flex flex-col gap-1.5 font-bold">
        Where are you?
        <select value={area} onChange={(e) => { setArea(e.target.value); setPick(null); }} className="min-h-12 w-full rounded-xl bg-white px-3 text-base font-semibold text-chalk">
          <option value="">Anywhere around Charlotte</option>
          {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
        </select>
      </label>
      <button type="button" onClick={go} className="btn btn-primary">{pick ? "Pick another one" : "Pick my pizza"}</button>
      <div aria-live="polite">
        {pick ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 text-center text-chalk">
            <p className="font-semibold">Tonight you are eating at</p>
            <p className="display text-4xl">{pick.name}</p>
            <p className="font-bold text-accent">{pick.label}. {pick.note}.</p>
            <a href={pick.map} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Get directions</a>
            <Link href={`/restaurants/${pick.slug}`} className="font-bold underline underline-offset-4">More about {pick.name}</Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
