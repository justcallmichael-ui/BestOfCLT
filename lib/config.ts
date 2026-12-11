/** Upvotes each person gets during nominations. */
export const VOTES_PER_VOTER = 10;

// Fixed on purpose: an old NEXT_PUBLIC_BRAND_NAME setting in the host was keeping the old name on the site.
const name = "CLT Best Of";
const slogan = "Your City. Your Vote. Your Winners.";
const presentedBy = process.env.NEXT_PUBLIC_PRESENTED_BY ?? "CLTBeat";
const igHandle = process.env.NEXT_PUBLIC_IG_HANDLE ?? "cltbeat";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const brand = {
  name,
  slogan,
  presentedBy,
  igHandle,
  siteUrl,
  /** Where the real estate button goes. Set NEXT_PUBLIC_REALTOR_URL to change it. */
  realtorUrl: process.env.NEXT_PUBLIC_REALTOR_URL ?? `https://www.instagram.com/${igHandle}/`,
  igUrl: `https://www.instagram.com/${igHandle}/`,
};

/**
 * Colors used by the generated share graphics. Mirrors app/globals.css today
 * (ink, panel, chalk, muted, accent, accent-ink). Change the brand colors here only.
 */
export const palette = {
  background: "#f7f2ea",
  panel: "#fffdf8",
  text: "#161412",
  muted: "#5b554d",
  accent: "#f82d26",
  accentText: "#161412",
};
