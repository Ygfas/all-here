import { describe, it, expect } from "vitest";
import { sameKey } from "../src/lib/auth.js";

describe("sameKey", () => {
  it("true untuk kunci identik", () => {
    expect(sameKey("abc123", "abc123")).toBe(true);
  });
  it("false untuk beda panjang / beda isi", () => {
    expect(sameKey("abc123", "abc1234")).toBe(false);
    expect(sameKey("abc123", "abc124")).toBe(false);
  });
  it("false untuk nilai bukan string", () => {
    expect(sameKey(undefined, "abc")).toBe(false);
    expect(sameKey("abc", null)).toBe(false);
  });
});
