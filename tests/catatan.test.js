import { describe, it, expect } from "vitest";
import { parseTautan, kunciJudul, petaCatatan } from "../src/lib/catatan.js";

describe("parseTautan", () => {
  it("ambil judul unik dalam [[...]] (trim, dedupe case-insensitive)", () => {
    expect(parseTautan("Lihat [[Metode]] dan [[ metode ]] serta [[Teori]].")).toEqual(["Metode", "Teori"]);
    expect(parseTautan("tanpa tautan")).toEqual([]);
    expect(parseTautan("")).toEqual([]);
    expect(parseTautan(null)).toEqual([]);
    expect(parseTautan("[[  ]] dan [[]]")).toEqual([]);
  });
});

describe("kunciJudul", () => {
  it("normalisasi huruf kecil + trim", () => {
    expect(kunciJudul("  Metode Penelitian ")).toBe("metode penelitian");
  });
});

describe("petaCatatan", () => {
  const notes = [
    { id: "a", title: "Ide Awal", body: "Nyambung ke [[Metode]] dan [[Metode]]." },
    { id: "b", title: "Metode", body: "Butuh [[Teori]] dan [[Belum Ada]]." },
    { id: "c", title: "Teori", body: "Tidak menautkan apa-apa." },
  ];

  it("simpul, sisi, backlink, belumAda", () => {
    const p = petaCatatan(notes);
    expect(p.simpul.map((s) => [s.id, s.tautanKeluar, s.tautanMasuk])).toEqual([
      ["a", ["b"], []],
      ["b", ["c"], ["a"]],
      ["c", [], ["b"]],
    ]);
    expect(p.sisi).toEqual([
      { dari: "a", ke: "b" },
      { dari: "b", ke: "c" },
    ]);
    expect(p.belumAda).toEqual([{ judul: "Belum Ada", dari: ["b"] }]);
  });

  it("cocok huruf kecil, tautan diri diabaikan, judul duplikat pakai yang pertama", () => {
    const p = petaCatatan([
      { id: "x", title: "Catatan", body: "[[catatan]] dan [[LAIN]]" },
      { id: "y", title: "Lain", body: "" },
      { id: "z", title: "lain", body: "" },
    ]);
    expect(p.sisi).toEqual([{ dari: "x", ke: "y" }]);
    expect(p.belumAda).toEqual([]);
  });

  it("kosong → kosong", () => {
    expect(petaCatatan([])).toEqual({ simpul: [], sisi: [], belumAda: [] });
  });
});
