import { getCloudflareContext } from "@opennextjs/cloudflare";

// Networks that hide where a voter is: iCloud Private Relay, VPNs, Tor and server companies.
// Home, office and phone carrier connections are not on this list. No list catches every VPN;
// add names here as they show up in the Worker logs (request.cf.asOrganization).
const MASKED = new RegExp(
  [
    "fastly", "akamai", "cloudflare", // relay and WARP
    "packethub", "m247", "datacamp", "tzulo", "performive", "quadranet", "code200", "\\bvpn", "proxy",
    "tor[- ]exit", "surf b\\.?v", "artikel10", "sabotage llc", "cia triad",
    "colocation", "server mania", "hosting", "data ?cent(er|re)", "ovh", "hetzner", "digitalocean",
    "linode", "vultr", "choopa", "leaseweb", "contabo", "online sas", "latitude\\.sh",
    "amazon", "\\baws\\b", "microsoft", "google cloud", "oracle",
  ].join("|"),
  "i",
);

/** Cloudflare reports Tor exits as country "T1". */
export function isMaskedNetwork(org: string | null | undefined, country?: string | null): boolean {
  return country === "T1" || MASKED.test(org ?? "");
}

export function maskedConnection(): boolean {
  try {
    const cf = getCloudflareContext().cf as { asOrganization?: string; country?: string } | undefined;
    return isMaskedNetwork(cf?.asOrganization, cf?.country);
  } catch {
    return false; // not running on Cloudflare (tests, local development)
  }
}

/** True only when Cloudflare says the visitor is in another country. */
export function outsideUs(): boolean {
  try {
    const cf = getCloudflareContext().cf as { country?: string } | undefined;
    return !!cf?.country && cf.country !== "US";
  } catch {
    return false;
  }
}
