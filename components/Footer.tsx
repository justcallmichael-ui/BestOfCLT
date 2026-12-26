import Link from "next/link";
import { brand } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-0 pb-28 pt-0 md:pb-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4">
        <p className="display text-center text-lg tracking-wide text-muted">{brand.slogan}</p>
        <a href={brand.igUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          Follow {brand.presentedBy} for updates
        </a>
        <p className="text-center text-sm text-muted">
          <Link href="/badges" className="font-semibold underline underline-offset-2">
            Restaurants: get your badge
          </Link>
        </p>
        <p className="text-center text-sm text-muted">
          <a href="/pizza-2026-voting" className="font-semibold underline underline-offset-2">
            2026 Pizza Contest: how the voting went
          </a>
        </p>
        <p className="text-center text-sm text-muted">
          <a href="/sponsors" className="font-semibold underline underline-offset-2">
            Sponsor or contact us
          </a>
        </p>
        <p className="text-center text-sm text-muted">
          Looking for a condo? Check out{" "}
          <a href="https://www.charlottecondos.com/" target="_blank" rel="noopener" className="font-semibold underline underline-offset-2">
            Charlotte Condos
          </a>
        </p>
      </div>
    </footer>
  );
}
