import { describe, it, expect } from "vitest";
import {
  shapiroWilk,
  levene,
  cronbachAlpha,
  spearman,
  mannWhitney,
  wilcoxon,
  anova,
  pairedTTest,
  welchTTest,
  postHocBonferroni,
  rankArray,
} from "../src/lib/statlanjut.js";

// Nilai acuan dihitung dengan scipy 1.16 (uv run --with scipy).
const rowsDari = (cols) => {
  const n = cols[Object.keys(cols)[0]].length;
  return Array.from({ length: n }, (_, i) => {
    const r = {};
    for (const [k, vals] of Object.entries(cols)) r[k] = vals[i];
    return r;
  });
};

describe("shapiroWilk", () => {
  it("cocok dengan scipy untuk n=8, 12, 6", () => {
    const a = shapiroWilk([12, 14, 15, 13, 16, 11, 17, 10]);
    expect(a.W).toBeCloseTo(0.9748582562936842, 6);
    expect(a.p).toBeCloseTo(0.9331651915833895, 3);
    const b = shapiroWilk([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(b.W).toBeCloseTo(0.9668963632914045, 6);
    expect(b.p).toBeCloseTo(0.8757314433658729, 3);
    const c = shapiroWilk([1, 2, 3, 4, 5, 6]);
    expect(c.W).toBeCloseTo(0.9818894288631077, 6);
    expect(c.p).toBeCloseTo(0.9605549608007041, 3);
  });

  it("tolak data terlalu sedikit / konstan", () => {
    expect(() => shapiroWilk([1, 2])).toThrow(/minimal 3/);
    expect(() => shapiroWilk([5, 5, 5])).toThrow(/variasi/);
  });
});

describe("levene", () => {
  it("contoh seimbang → F=0 p=1; contoh berbeda varians → p kecil", () => {
    const r1 = levene(
      rowsDari({ g: ["a", "a", "a", "a", "a", "b", "b", "b", "b", "b"], v: [10, 11, 13, 12, 9, 14, 15, 16, 13, 17] }),
      "g",
      "v",
    );
    expect(r1.F).toBeCloseTo(0, 6);
    expect(r1.p).toBeCloseTo(1, 6);

    const r2 = levene(
      rowsDari({ g: ["a", "a", "a", "a", "b", "b", "b", "b"], v: [1, 2, 3, 4, 10, 20, 30, 40] }),
      "g",
      "v",
    );
    expect(r2.df1).toBe(1);
    expect(r2.df2).toBe(6);
    expect(r2.F).toBeGreaterThan(0);
    expect(r2.p).toBeLessThan(0.05);
  });
});

describe("cronbachAlpha + item-total", () => {
  it("alpha 0,6 dan r item pertama 0,9303 (scipy)", () => {
    const rows = rowsDari({
      a: [4, 2, 5, 3, 4],
      b: [5, 3, 5, 4, 4],
      c: [3, 4, 4, 2, 3],
    });
    const r = cronbachAlpha(rows, ["a", "b", "c"]);
    expect(r.k).toBe(3);
    expect(r.n).toBe(5);
    expect(r.alpha).toBeCloseTo(0.6, 9);
    expect(r.itemTotal[0].r).toBeCloseTo(0.9302605094190631, 6);
    expect(r.itemTotal[0].p).toBeCloseTo(0.02187539878275803, 4);
  });

  it("tolak kolom kurang dari 2", () => {
    expect(() => cronbachAlpha([{ a: 1 }], ["a"])).toThrow(/minimal 2 kolom/);
  });
});

describe("rankArray & spearman", () => {
  it("rata-rata rank untuk ties", () => {
    expect(rankArray([10, 20, 20, 30])).toEqual([1, 2.5, 2.5, 4]);
  });

  it("cocok dengan scipy (tanpa & dengan ties)", () => {
    const r1 = spearman(rowsDari({ x: [1, 2, 3, 4, 5, 6], y: [2, 1, 4, 3, 6, 5] }), "x", "y");
    expect(r1.rho).toBeCloseTo(0.8285714285714287, 9);
    expect(r1.p).toBeCloseTo(0.04156268221574335, 5);
    const r2 = spearman(rowsDari({ x: [1, 2, 3, 4, 5, 5, 7], y: [2, 1, 4, 3, 6, 6, 8] }), "x", "y");
    expect(r2.rho).toBeCloseTo(0.9272727272727274, 9);
    expect(r2.p).toBeCloseTo(0.002633681095339848, 5);
  });
});

describe("mannWhitney", () => {
  it("cocok dengan scipy (kontinuitas + ties)", () => {
    const r = mannWhitney(
      rowsDari({ g: ["a", "a", "a", "a", "a", "b", "b", "b", "b", "b"], v: [10, 11, 13, 12, 9, 14, 15, 16, 13, 17] }),
      "g",
      "v",
    );
    expect(r.U).toBeCloseTo(0.5, 9);
    expect(r.p).toBeCloseTo(0.015970696353780123, 5);
  });
});

describe("wilcoxon", () => {
  it("cocok dengan scipy (kontinuitas + ties)", () => {
    const r = wilcoxon(
      rowsDari({ a: [10, 11, 13, 12, 9], b: [14, 15, 16, 13, 17] }),
      "a",
      "b",
    );
    expect(r.T).toBe(0);
    expect(r.p).toBeCloseTo(0.05790726541729722, 5);
  });
});

describe("anova", () => {
  it("F=27 p=0,001 untuk 3 kelompok [1,2,3] dst", () => {
    const rows = rowsDari({
      g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"],
      v: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    });
    const r = anova(rows, "g", "v");
    expect(r.F).toBeCloseTo(27, 9);
    expect(r.df1).toBe(2);
    expect(r.df2).toBe(6);
    expect(r.p).toBeCloseTo(0.001, 6);
    expect(r.eta2).toBeCloseTo(54 / 60, 9);
  });
});

describe("pairedTTest, welchTTest, postHocBonferroni", () => {
  it("paired t cocok scipy", () => {
    const r = pairedTTest(
      rowsDari({ a: [12, 14, 15, 13, 16, 11], b: [10, 11, 13, 12, 9, 14] }),
      "a",
      "b",
    );
    expect(r.n).toBe(6);
    expect(r.meanDiff).toBeCloseTo(2, 9);
    expect(r.sdDiff).toBeCloseTo(3.22490309931942, 6);
    expect(r.t).toBeCloseTo(1.5191090506254998, 6);
    expect(r.df).toBe(5);
    expect(r.p).toBeCloseTo(0.189200951902322, 5);
  });

  it("Welch cocok scipy", () => {
    const r = welchTTest(
      rowsDari({ g: ["a", "a", "a", "a", "a", "b", "b", "b", "b", "b"], v: [10, 11, 13, 12, 9, 14, 15, 16, 13, 17] }),
      "g",
      "v",
    );
    expect(r.t).toBeCloseTo(-4, 9);
    expect(r.df).toBeCloseTo(8, 6);
    expect(r.p).toBeCloseTo(0.003949772803445323, 6);
  });

  it("post-hoc Bonferroni: 3 kelompok [1..9], selisih 3 → p bonf 0,0312", () => {
    const rows = rowsDari({
      g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"],
      v: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    });
    const r = postHocBonferroni(rows, "g", "v");
    expect(r.pasangan).toHaveLength(3);
    const ab = r.pasangan.find((p) => p.a === "a" && p.b === "b");
    expect(ab.selisih).toBeCloseTo(-3, 9);
    expect(ab.p).toBeCloseTo(0.031205162806392295, 6);
    expect(ab.signifikan).toBe(true);
  });
});
