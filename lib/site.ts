import { brand } from "@/lib/config";

/** The public address, for search engines. Never localhost. */
export const SITE = brand.siteUrl.startsWith("https://") ? brand.siteUrl.replace(/\/$/, "") : "https://cltbestof.com";
