import { getCloudflareContext } from "@opennextjs/cloudflare";

// iCloud Private Relay (and Cloudflare WARP) leave through these companies. Home, office and
// phone carrier connections do not, so a vote arriving through one has a masked address.
export function isMaskedNetwork(org: string | null | undefined): boolean {
  return /fastly|akamai|cloudflare/i.test(org ?? "");
}

export function maskedConnection(): boolean {
  try {
    const cf = getCloudflareContext().cf as { asOrganization?: string } | undefined;
    return isMaskedNetwork(cf?.asOrganization);
  } catch {
    return false; // not running on Cloudflare (tests, local development)
  }
}
