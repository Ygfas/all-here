import { describe, it, expect } from "vitest";
import { chunkPages, cosine, topK } from "../src/lib/retrieval.js";

describe("chunkPages", () => {
  const long = "Kalimat satu. ".repeat(120);
  const chunks = chunkPages([
    { page: 1, text: long },
    { page: 2, text: "Halaman dua berisi ringkasan singkat penutup." },
  ]);

  it("memecah halaman panjang jadi beberapa chunk ≤ 900 char", () => {
    const page1 = chunks.filter((c) => c.page === 1);
    expect(page1.length).toBeGreaterThanOrEqual(2);
    for (const c of page1) {
      expect(c.text.length).toBeLessThanOrEqual(900);
      expect(c.text.length).toBeGreaterThan(0);
    }
  });

  it("mempertahankan nomor halaman, halaman pendek tetap ada", () => {
    expect(chunks.some((c) => c.page === 2)).toBe(true);
    const p2 = chunks.find((c) => c.page === 2);
    expect(p2.text).toContain("ringkasan singkat");
  });

  it("halaman kosong dilewati", () => {
    expect(chunkPages([{ page: 1, text: "   " }])).toEqual([]);
  });
});

describe("cosine", () => {
  it("vektor identik = 1, ortogonal = 0", () => {
    expect(cosine([1, 0], [1, 0])).toBeCloseTo(1, 8);
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0, 8);
  });
  it("vektor nol → 0 (tidak NaN)", () => {
    expect(cosine([0, 0], [1, 0])).toBe(0);
  });
});

describe("topK", () => {
  it("mengurutkan menurun dan memotong ke k", () => {
    const items = [
      { id: "a", embedding: [1, 0] },
      { id: "b", embedding: [0, 1] },
      { id: "c", embedding: [0.7, 0.7] },
    ];
    const top = topK([1, 0], items, 2);
    expect(top.map((t) => t.id)).toEqual(["a", "c"]);
    expect(top[0].score).toBeCloseTo(1, 8);
    expect(top[1].score).toBeGreaterThan(0.5);
  });
});
