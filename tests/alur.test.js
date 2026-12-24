import { describe, it, expect } from "vitest";
import { ADMIN_SIDANG, OUTLINE_BAB, TOTAL_OUTLINE, itemOutlineValid, progresOutline, ringkasAdmin } from "../src/lib/alur.js";

describe("OUTLINE_BAB", () => {
  it("5 bab, total 16 subbab", () => {
    expect(Object.keys(OUTLINE_BAB)).toEqual(["bab1", "bab2", "bab3", "bab4", "bab5"]);
    expect(TOTAL_OUTLINE).toBe(16);
    expect(ADMIN_SIDANG.length).toBe(6);
  });
});

describe("itemOutlineValid", () => {
  it("bab valid + judul 1..120", () => {
    expect(itemOutlineValid("bab1", "Latar belakang masalah")).toBe(true);
    expect(itemOutlineValid(" bab1 ", "x")).toBe(false);
    expect(itemOutlineValid("bab9", "X")).toBe(false);
    expect(itemOutlineValid("bab1", "   ")).toBe(false);
    expect(itemOutlineValid("bab1", "x".repeat(121))).toBe(false);
    expect(itemOutlineValid("bab1", null)).toBe(false);
  });
});

describe("progresOutline", () => {
  it("hitung per bab dan total", () => {
    const p = progresOutline([
      { chapter: "bab1", done: true },
      { chapter: "bab1", done: false },
      { chapter: "bab3", done: true },
    ]);
    expect(p.selesai).toBe(2);
    expect(p.total).toBe(3);
    expect(p.perBab).toEqual([
      { chapter: "bab1", selesai: 1, total: 2 },
      { chapter: "bab2", selesai: 0, total: 0 },
      { chapter: "bab3", selesai: 1, total: 1 },
      { chapter: "bab4", selesai: 0, total: 0 },
      { chapter: "bab5", selesai: 0, total: 0 },
    ]);
  });

  it("kosong → nol semua", () => {
    const p = progresOutline([]);
    expect(p).toMatchObject({ selesai: 0, total: 0 });
  });
});

describe("ringkasAdmin", () => {
  it("hitung selesai/total", () => {
    expect(ringkasAdmin([{ done: true }, { done: false }])).toEqual({ selesai: 1, total: 2 });
    expect(ringkasAdmin()).toEqual({ selesai: 0, total: 0 });
  });
});
