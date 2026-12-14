/** "Presented by" strip shown under the site header. */
export function SponsorBar() {
  return (
    <a
      href="https://www.instagram.com/lumesmiles_ballantyne/"
      target="_blank"
      rel="sponsored noopener noreferrer"
      className="block bg-white"
      aria-label="Presented by Lume Pediatric Dentistry and Orthodontics"
    >
      <div className="mx-auto flex w-full max-w-5xl items-center justify-center gap-3 px-4 py-2">
        <span className="text-xs font-semibold uppercase tracking-widest text-neutral-500">Presented by</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/sponsors/lume.png" alt="Lume Pediatric Dentistry & Orthodontics" width={116} height={101} className="h-12 w-auto" />
      </div>
    </a>
  );
}
