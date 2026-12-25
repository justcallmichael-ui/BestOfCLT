import { isNoIg } from "@/lib/handles";
import type { Place } from "@/lib/services/contests";

/** A place's name and handle. Opens its Instagram when it has one. */
export function PlaceLink({ place, className = "" }: { place: Place; className?: string }) {
  if (isNoIg(place.igHandle)) return <span className={className}>{place.name}</span>;
  return (
    <a href={`https://www.instagram.com/${encodeURIComponent(place.igHandle)}/`} target="_blank" rel="noopener noreferrer" className={className}>
      {place.name}
      <span className="block truncate text-sm font-semibold text-accent">@{place.igHandle}</span>
    </a>
  );
}
