import { brand } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-10 pb-28 pt-6 md:pb-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-4 px-4">
        <p className="display text-center text-lg tracking-wide text-muted">{brand.slogan}</p>
        <a href={brand.igUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          Follow {brand.presentedBy} for updates
        </a>
        <a href={brand.realtorUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
          Buying or selling in Charlotte? Talk to Cookie
        </a>
        <p className="text-center text-xs text-muted">Michael Cook, ProStead Realty</p>
      </div>
    </footer>
  );
}
