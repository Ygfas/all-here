import { describe, it, expect } from "vitest";
import { rapikanData } from "../src/lib/clean.js";

const ds = () => ({
  name: "uji",
  columns: [
    { name: "nama", type: "string" },
    { name: "nilai", type: "string" },
    { name: "skor", type: "number" },
  ],
  rows: [
    { nama: "  Ani   Lestari ", nilai: "12,5", skor: 80 },
    { nama: "Budi", nilai: "abc", skor: "" },
    { nama: "", nilai: "", skor: "" },
    { nama: "Budi", nilai: "9", skor: 70 },
    { nama: "Budi", nilai: "9", skor: 70 },
    { nama: "Citra", nilai: "", skor: 100 },
  ],
});

describe("rapikanData", () => {
  it("tanpa opsi → salinan utuh, laporan nol", () => {
    const asli = ds();
    const { dataset, laporan } = rapikanData(asli, {});
    expect(dataset.rows).toHaveLength(6);
    expect(dataset.name).toBe("uji");
    expect(laporan).toMatchObject({ totalAwal: 6, sisaBaris: 6, duplikat: 0, kosong: 0 });
    expect(asli.rows[0].nama).toBe("  Ani   Lestari ");
  });

  it("trim + desimalKoma mengubah kolom nilai jadi angka", () => {
    const { dataset, laporan } = rapikanData(ds(), { trim: true, desimalKoma: true });
    expect(dataset.rows[0].nama).toBe("Ani Lestari");
    // ada "abc" → kolom nilai tidak dikonversi
    expect(dataset.columns.find((c) => c.name === "nilai").type).toBe("string");
    expect(laporan.kolomAngkaBaru).toEqual([]);
    const bersih = {
      columns: [{ name: "nilai", type: "string" }],
      rows: [{ nilai: "12,5" }, { nilai: "9" }, { nilai: "" }],
    };
    const r = rapikanData(bersih, { desimalKoma: true });
    expect(r.dataset.columns[0].type).toBe("number");
    expect(r.dataset.rows.map((x) => x.nilai)).toEqual([12.5, 9, ""]);
    expect(r.laporan.kolomAngkaBaru).toEqual(["nilai"]);
  });

  it("paksaAngka: non-angka jadi kosong dan dihitung", () => {
    const { dataset, laporan } = rapikanData(ds(), { trim: true, paksaAngka: true, kolomAngka: ["nilai"] });
    expect(dataset.columns.find((c) => c.name === "nilai").type).toBe("number");
    expect(dataset.rows[1].nilai).toBe("");
    expect(laporan.nonAngka).toEqual({ nilai: 1 });
    expect(dataset.rows[0].nilai).toBe(12.5);
  });

  it("buangKosong + buangDuplikat menghitung dan membuang baris tepat", () => {
    const { dataset, laporan } = rapikanData(ds(), { trim: true, buangKosong: true, buangDuplikat: true });
    expect(laporan.kosong).toBe(1);
    expect(laporan.duplikat).toBe(1);
    expect(laporan.sisaBaris).toBe(4);
    expect(dataset.rows.filter((r) => r.nama === "Budi" && r.nilai === "9")).toHaveLength(1);
    expect(dataset.rows.filter((r) => r.nama === "Budi")).toHaveLength(2);
  });

  it("isiKosong: hapus, mean, median, modus", () => {
    const dasar = {
      columns: [
        { name: "k", type: "string" },
        { name: "n", type: "number" },
      ],
      rows: [
        { k: "a", n: 10 },
        { k: "a", n: "" },
        { k: "b", n: 20 },
        { k: "a", n: 30 },
        { k: "", n: 40 },
      ],
    };
    expect(rapikanData(dasar, { isiKosong: "hapus" }).dataset.rows).toEqual([
      { k: "a", n: 10 },
      { k: "b", n: 20 },
      { k: "a", n: 30 },
    ]);
    const mean = rapikanData(dasar, { isiKosong: "mean" });
    expect(mean.dataset.rows[1].n).toBe(25);
    expect(mean.laporan.diisi).toEqual({ n: 1 });
    const med = rapikanData(dasar, { isiKosong: "median" });
    expect(med.dataset.rows[1].n).toBe(25);
    const mod = rapikanData(dasar, { isiKosong: "modus" });
    expect(mod.dataset.rows[4].k).toBe("a");
    expect(mod.laporan.diisi).toEqual({ k: 1 });
  });
});
