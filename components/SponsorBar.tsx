"use client";

import { useEffect, useState } from "react";

type Sponsor = {
  href: string;
  label: string;
  /** Logo image, or null to show the name as text. */
  logo: { src: string; width: number; height: number } | null;
  text?: string;
};

const SPONSORS: Sponsor[] = [
  {
    href: "https://lumesmiles.com",
    label: "Lume Pediatric Dentistry & Orthodontics",
    logo: { src: "/sponsors/lume.png", width: 116, height: 101 },
  },
  {
    href: "https://charlottecondos.com",
    label: "CharlotteCondos.com",
    logo: { src: "/sponsors/charlottecondos.png", width: 510, height: 200 },
  },
];

const ROTATE_MS = 5000;

/** "Presented by" strip under the site header. Rotates between sponsors. */
export function SponsorBar() {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (SPONSORS.length < 2) return;
    let reduce = false;
    try {
      reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {}
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % SPONSORS.length), ROTATE_MS);
    return () => clearInterval(t);
  }, []);

  const s = SPONSORS[i];
  return (
    <a
      href={s.href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      className="block bg-white"
      aria-label={`Presented by ${s.label}`}
    >
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-center gap-3 px-4">
        <span className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Presented by</span>
        <span key={i} className="flex h-12 items-center animate-[sponsorfade_400ms_ease-out]">
          {s.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.logo.src} alt={s.label} width={s.logo.width} height={s.logo.height} className="h-12 w-auto" />
          ) : (
            <span className="text-xl font-extrabold tracking-tight text-neutral-900">{s.text}</span>
          )}
        </span>
      </div>
    </a>
  );
}
