import { describe, it, expect } from "vitest";
import { retryOnce } from "@/lib/db";
describe("retryOnce", () => {
  it("retries once only when allowed", async () => {
    let n = 0;
    const flaky = async () => { if (++n === 1) throw new Error("boom"); return n; };
    expect(await retryOnce(flaky, () => true)).toBe(2);
    n = 0;
    await expect(retryOnce(flaky, () => false)).rejects.toThrow("boom");
    expect(n).toBe(1);
  });
});
