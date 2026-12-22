import { afterEach, describe, expect, it, vi } from "vitest";
import { signCookieValue } from "@/lib/cookie";
import { hasHumanPass, humanSetCookie, verifyTurnstile } from "@/lib/human";
import { clientIp } from "@/lib/ip";
import { isMaskedNetwork } from "@/lib/masked";

const req = (headers: Record<string, string>) => new Request("https://cltbestof.com/api/vote", { headers });
const pass = (id: string, now?: number) => humanSetCookie(id, now).split(";")[0];

afterEach(() => vi.unstubAllGlobals());

describe("human pass", () => {
  it("works only for the voter cookie it was issued to", () => {
    expect(hasHumanPass(req({ cookie: `v=${signCookieValue("one")}; ${pass("one")}` }))).toBe(true);
    expect(hasHumanPass(req({ cookie: `v=${signCookieValue("two")}; ${pass("one")}` }))).toBe(false);
    expect(hasHumanPass(req({ cookie: pass("one") }))).toBe(false);
  });

  it("expires", () => {
    const old = pass("one", Date.now() - 2 * 86_400_000);
    expect(hasHumanPass(req({ cookie: `v=${signCookieValue("one")}; ${old}` }))).toBe(false);
  });

  it("requires success, the vote action and our hostname", async () => {
    const reply = (body: object) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body)));
    reply({ success: true, action: "vote", hostname: "cltbestof.com" });
    expect(await verifyTurnstile("t", "1.1.1.1")).toBe(true);
    reply({ success: true, action: "vote", hostname: "evil.example" });
    expect(await verifyTurnstile("t", "1.1.1.1")).toBe(false);
    reply({ success: false });
    expect(await verifyTurnstile("t", "1.1.1.1")).toBe(false);
  });
});

describe("clientIp", () => {
  it("ignores a faked x-forwarded-for when Cloudflare gives the address", () => {
    expect(clientIp(req({ "cf-connecting-ip": "5.5.5.5", "x-forwarded-for": "1.2.3.4" }))).toBe("5.5.5.5");
  });
});

describe("masked connections", () => {
  it("refuses relay networks and leaves carriers alone", () => {
    expect(isMaskedNetwork("Fastly, Inc.")).toBe(true);
    expect(isMaskedNetwork("Cloudflare London, LLC")).toBe(true);
    expect(isMaskedNetwork("Packethub United States")).toBe(true);
    expect(isMaskedNetwork("Anything", "T1")).toBe(true);
    for (const org of ["Charter Communications LLC", "Comcast Cable", "T-Mobile USA", "Verizon Business",
      "AT&T Enterprises", "Metronet", "Comporium, Inc", "Google Fiber", "SpaceX Starlink"]) {
      expect(isMaskedNetwork(org, "US")).toBe(false);
    }
    expect(isMaskedNetwork(undefined)).toBe(false);
  });
});
