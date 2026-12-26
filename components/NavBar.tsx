"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; hidden?: boolean; match?: string };

/** The menu: a bar at the bottom on phones, under the logo on computers. */
export function NavBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/10 bg-ink/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:static md:border-b md:border-t-0 md:pb-0"
    >
      <ul className="mx-auto flex w-full max-w-5xl gap-1 p-1.5 md:justify-center md:gap-2 md:p-2">
        {items.map((item) => {
          const active = pathname === item.href || (!!item.match && (pathname === item.match || (item.match !== "/" && pathname.startsWith(`${item.match}/`))));
          return (
            <li key={item.href} className="flex-1" aria-hidden={item.hidden || undefined}>
              <Link
                href={item.href}
                tabIndex={item.hidden ? -1 : undefined}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center justify-center whitespace-nowrap rounded-full text-[0.78rem] font-bold sm:text-[0.95rem] md:px-6 ${
                  active ? "bg-accent text-white" : "text-muted hover:bg-panel-2"
                } ${item.hidden ? "invisible" : ""}`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The menu for pages that are not part of one running contest. */
export function SiteNav() {
  return (
    <NavBar
      items={[
        { href: "/", label: "Home" },
        { href: "/vote", label: "Vote" },
        { href: "/winners", label: "Winners", match: "/winners" },
        { href: "/pizza", label: "Pizza", match: "/pizza" },
        { href: "/sponsors", label: "Sponsors" },
      ]}
    />
  );
}
