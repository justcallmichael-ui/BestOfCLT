// Visitor-local time formatting. All callers are client components that render after data loads.

function dayKey(d: Date): number {
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
}

/** Always a hard date: "12/4/2026 12:00 PM EST (Tomorrow)". Today and Tomorrow are added in parentheses. */
export function formatWhen(iso: string, nowMs: number = Date.now()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diff = dayKey(d) - dayKey(new Date(nowMs));
  const date = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(d);
  const rel = diff === 0 ? " (Today)" : diff === 1 ? " (Tomorrow)" : "";
  return `${date} ${time}${rel}`;
}

export function formatScore(n: number | null): string | null {
  return n === null ? null : n.toLocaleString("en-US");
}
