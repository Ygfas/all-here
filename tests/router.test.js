import { describe, it, expect } from "vitest";
import { routeQuestion, pilihUji } from "../src/lib/router.js";

const cols = [
  { name: "nama", type: "string" },
  { name: "kelas", type: "string" },
  { name: "jam_belajar", type: "number" },
  { name: "nilai", type: "number" },
];
const rows = [{ nama: "A", kelas: "X", jam_belajar: 2, nilai: 70 }];

describe("routeQuestion", () => {
  it("pertanyaan statistik + ada dataset → data", () => {
    expect(routeQuestion("uji korelasi jam belajar dan nilai", { hasDataset: true })).toBe("data");
  });
  it("tanpa dataset → docs", () => {
    expect(routeQuestion("uji korelasi jam belajar dan nilai", { hasDataset: false })).toBe("docs");
  });
  it("mode manual menang", () => {
    expect(routeQuestion("uji korelasi", { hasDataset: true, manual: "docs" })).toBe("docs");
    expect(routeQuestion("paper apa ini", { hasDataset: false, manual: "data" })).toBe("data");
  });
  it("pertanyaan literatur → docs walau ada dataset", () => {
    expect(routeQuestion("paper mana yang bahas asumsi?", { hasDataset: true })).toBe("docs");
  });
});

describe("pilihUji", () => {
  it("korelasi memilih pearson + kolom yang disebut", () => {
    expect(pilihUji("korelasi jam belajar dan nilai", cols, rows)).toEqual({
      test: "pearson",
      x: "jam_belajar",
      y: "nilai",
    });
  });
  it("uji t memilih kelompok kategorikal + kolom numerik", () => {
    expect(pilihUji("uji t nilai antara kelas", cols, rows)).toEqual({
      test: "uji-t",
      group: "kelas",
      value: "nilai",
    });
  });
  it("chi-square butuh dua kolom kategorikal", () => {
    expect(pilihUji("uji chi square nama dan kelas", cols, rows)).toEqual({
      test: "chi-square",
      a: "nama",
      b: "kelas",
    });
  });
  it("pertanyaan umum → null", () => {
    expect(pilihUji("halo apa kabar", cols, rows)).toBeNull();
  });
});
