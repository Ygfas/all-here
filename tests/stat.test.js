import { describe, it, expect } from "vitest";
import { describe as describeCol, tTestIndependent, pearson, regression, chiSquare } from "../src/lib/stat.js";

const rowsT = [
  { g: "A", v: 12 }, { g: "A", v: 14 }, { g: "A", v: 15 }, { g: "A", v: 13 }, { g: "A", v: 16 },
  { g: "B", v: 10 }, { g: "B", v: 11 }, { g: "B", v: 13 }, { g: "B", v: 12 }, { g: "B", v: 9 },
];

const XY = [1, 2, 3, 4, 5].map((x, i) => ({ x, y: [2, 4, 5, 4, 5][i] }));

const rowsChi = [
  { a: "X", b: "P" }, { a: "X", b: "P" }, { a: "X", b: "P" }, { a: "X", b: "P" }, { a: "X", b: "P" },
  { a: "X", b: "P" }, { a: "X", b: "P" }, { a: "X", b: "P" }, { a: "X", b: "P" }, { a: "X", b: "P" },
  ...Array.from({ length: 20 }, () => ({ a: "X", b: "Q" })),
  ...Array.from({ length: 20 }, () => ({ a: "Y", b: "P" })),
  ...Array.from({ length: 10 }, () => ({ a: "Y", b: "Q" })),
];

describe("stat", () => {
  it("describe: mean, sd sampel, median, min, max", () => {
    const d = describeCol([1, 2, 3, 4, 5]);
    expect(d.n).toBe(5);
    expect(d.mean).toBeCloseTo(3, 6);
    expect(d.sd).toBeCloseTo(1.5811, 3);
    expect(d.median).toBe(3);
    expect(d.min).toBe(1);
    expect(d.max).toBe(5);
  });

  it("uji t independen (varians sama): t=3, df=8, p=0.017072, d=1.8974", () => {
    const r = tTestIndependent(rowsT, "g", "v");
    expect(r.n1).toBe(5);
    expect(r.n2).toBe(5);
    expect(r.m1).toBeCloseTo(14, 6);
    expect(r.m2).toBeCloseTo(11, 6);
    expect(r.t).toBeCloseTo(3.0, 6);
    expect(r.df).toBe(8);
    expect(r.p).toBeCloseTo(0.017072, 4);
    expect(r.d).toBeCloseTo(1.8974, 3);
    expect(r.groups).toEqual(["A", "B"]);
  });

  it("uji t menolak bila kelompok bukan dua", () => {
    expect(() => tTestIndependent([{ g: "A", v: 1 }, { g: "A", v: 2 }], "g", "v")).toThrow(/2 kelompok/);
  });

  it("korelasi Pearson: r=0.774597, t=2.1213, df=3, p=0.124027", () => {
    const r = pearson(XY, "x", "y");
    expect(r.n).toBe(5);
    expect(r.r).toBeCloseTo(0.7745967, 4);
    expect(r.t).toBeCloseTo(2.1213, 3);
    expect(r.df).toBe(3);
    expect(r.p).toBeCloseTo(0.124027, 4);
  });

  it("regresi linear: slope 0.6, intercept 2.2, r2 0.6, F 4.5, p 0.124027", () => {
    const r = regression(XY, "x", "y");
    expect(r.slope).toBeCloseTo(0.6, 6);
    expect(r.intercept).toBeCloseTo(2.2, 6);
    expect(r.r2).toBeCloseTo(0.6, 6);
    expect(r.F).toBeCloseTo(4.5, 4);
    expect(r.df1).toBe(1);
    expect(r.df2).toBe(3);
    expect(r.p).toBeCloseTo(0.124027, 4);
  });

  it("chi-square: chi2 6.666667, df 1, p 0.009823, V 0.333333", () => {
    const r = chiSquare(rowsChi, "a", "b");
    expect(r.chi2).toBeCloseTo(6.666667, 3);
    expect(r.df).toBe(1);
    expect(r.p).toBeCloseTo(0.009823, 4);
    expect(r.cramersV).toBeCloseTo(0.333333, 3);
    expect(r.table).toEqual([[10, 20], [20, 10]]);
    expect(r.expected[0][0]).toBeCloseTo(15, 6);
  });
});
