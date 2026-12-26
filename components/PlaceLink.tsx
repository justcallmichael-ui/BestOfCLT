import Link from "next/link";
import { isNoIg } from "@/lib/handles";
import { placeByHandle } from "@/lib/places";
import type { Place } from "@/lib/services/contests";

/** A place's name and handle. Opens its own page here, or its Instagram when it has no page yet. */
export function PlaceLink({ place, className = "" }: { place: Place; className?: string }) {
  const page = placeByHandle(place.igHandle);
  const inside = (
    <>
      {place.name}
      {isNoIg(place.igHandle) ? null : <span className="block truncate text-sm font-semibold text-accent">@{place.igHandle}</span>}
    </>
  );
  if (page) {
    return (
      <Link href={`/restaurants/${page.slug}`} className={className}>
        {place.name}
        <span className="mt-1 block text-sm font-bold text-accent underline underline-offset-4">
          {page.spots.length > 1 ? `See ${page.spots.length} locations` : "See location"}
        </span>
      </Link>
    );
  }
  if (isNoIg(place.igHandle)) return <span className={className}>{place.name}</span>;
  return (
    <a href={`https://www.instagram.com/${encodeURIComponent(place.igHandle)}/`} target="_blank" rel="noopener noreferrer" className={className}>
      {inside}
    </a>
  );
}
