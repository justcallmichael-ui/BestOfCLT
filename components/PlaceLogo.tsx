/**
 * A letter circle for a place. Instagram logos are turned off: they added a lot of traffic
 * and many never loaded. lib/services/logos.ts is kept in case they come back.
 */
export function PlaceLogo({ handle, name, size = 40 }: { handle: string; name: string; size?: number }) {
  const letter = (name.trim()[0] ?? handle[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }}
      className="display inline-flex shrink-0 items-center justify-center rounded-full border border-line bg-panel-2 text-muted"
    >
      {letter}
    </span>
  );
}
