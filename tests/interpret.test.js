import { describe, it, expect } from "vitest";
import { interpret } from "../src/lib/interpret.js";

describe("interpret", () => {
  it("uji t signifikan menyebut signifikan, p, dan asumsi varians", () => {
    const s = interpret("uji-t", {
      groups: ["A", "B"], n1: 5, n2: 5, m1: 14, m2: 11, t: 3.0, df: 8, p: 0.017072, d: 1.8974,
    });
    expect(s).toMatch(/signifikan/);
    expect(s).toContain("p = 0,017");
    expect(s).toContain("t(8) = 3,00");
    expect(s).toMatch(/varians/);
  });

  it("uji t tidak signifikan menyebut tidak cukup bukti", () => {
    const s = interpret("uji-t", {
      groups: ["A", "B"], n1: 5, n2: 5, m1: 14, m2: 11, t: 1.6, df: 8, p: 0.124027, d: 0.5,
    });
    expect(s).toMatch(/tidak cukup bukti/i);
    expect(s).toContain("p = 0,124");
  });

  it("p sangat kecil ditulis p < 0,001", () => {
    const s = interpret("pearson", { n: 30, r: 0.82, t: 7.5, df: 28, p: 0.000004 });
    expect(s).toContain("p < 0,001");
    expect(s).toContain("r = 0,82");
    expect(s).toMatch(/signifikan/);
  });

  it("deskriptif menyebut rata-rata dengan koma desimal", () => {
    const s = interpret("deskriptif", { name: "nilai", n: 5, mean: 3, sd: 1.5811, min: 1, max: 5, median: 3 });
    expect(s).toContain("Rata-rata 3,00");
    expect(s).toContain("median 3,00");
    expect(s).toContain("nilai");
  });

  it("regresi signifikan menyebut arah dan R2", () => {
    const s = interpret("regresi", {
      n: 30, slope: 0.6, intercept: 2.2, r2: 0.42, F: 20.1, df1: 1, df2: 28, p: 0.0001,
    });
    expect(s).toMatch(/signifikan/);
    expect(s).toContain("R² = 0,42");
    expect(s).toMatch(/naik/);
  });

  it("chi-square tidak signifikan", () => {
    const s = interpret("chi-square", { chi2: 1.2, df: 1, p: 0.27, cramersV: 0.1 });
    expect(s).toMatch(/tidak cukup bukti/i);
    expect(s).toContain("p = 0,270");
  });

  it("mengembalikan pesan umum untuk uji tak dikenal", () => {
    expect(interpret("entah", {})).toBeTypeOf("string");
  });
});
