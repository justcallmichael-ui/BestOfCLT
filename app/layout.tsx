import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import "./globals.css";
import { brand } from "@/lib/config";
import { Footer } from "@/components/Footer";
import { SponsorBar } from "@/components/SponsorBar";

const description = `${brand.slogan} Vote head to head for the best local spots in Charlotte. Presented by ${brand.presentedBy}.`;

export const metadata: Metadata = {
  metadataBase: new URL(brand.siteUrl),
  icons: { icon: "/logo.png?v=2", apple: "/logo.png?v=2" },
  title: {
    default: `${brand.name}: the Charlotte bracket`,
    template: `%s | ${brand.name}`,
  },
  description,
  openGraph: {
    title: `${brand.name}: the Charlotte bracket`,
    description,
    siteName: brand.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: `${brand.name}: the Charlotte bracket`,
    description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f2ea",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <Script id="va-init" strategy="afterInteractive">
          {"window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };"}
        </Script>
        <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-black"
        >
          Skip to content
        </a>
        <div className="flex min-h-dvh flex-col">
          <header className="border-b border-line/10 bg-ink">
            <div className="mx-auto flex min-h-16 w-full max-w-5xl items-center justify-center px-4 py-1">
              <Link
                href="/"
                className="display flex items-center gap-2 text-2xl text-chalk"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png?v=2" alt={brand.name} width={104} height={100} className="h-28 w-auto" />
              </Link>
            </div>
          </header>
          <SponsorBar />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
