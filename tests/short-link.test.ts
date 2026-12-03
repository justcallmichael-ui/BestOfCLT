import { describe, expect, it } from "vitest";
import { shortEntrantUrl } from "@/lib/share/posts";

describe("shortEntrantUrl", () => {
  it("builds site/p/handle without a tournament slug", () => {
    expect(shortEntrantUrl("zepeddies", "https://www.cltbestof.com/")).toBe("https://www.cltbestof.com/p/zepeddies");
    expect(shortEntrantUrl("pie_zaa", "https://cltbestof.com")).toBe("https://cltbestof.com/p/pie_zaa");
  });
});
