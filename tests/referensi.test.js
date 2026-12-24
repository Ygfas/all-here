import { describe, it, expect } from "vitest";
import { parseBibTeX, parseRIS, parseReferensi, saringReferensiBaru } from "../src/lib/referensi.js";

const BIB = `
@article{sugiyono2020,
  author = {Sugiyono},
  year = {2020},
  title = {Metode Penelitian Kuantitatif},
  journal = {Alfabeta},
  pages = {187--200}
}

@book{creswell2018,
  author = "Creswell, J. W. and Creswell, J. D.",
  date = {2018},
  title = {Research Design},
  publisher = {SAGE Publications},
  doi = {10.4135/9781529714293}
}
`;

const RIS = `TY  - JOUR
AU  - Ramadhan, A.
AU  - Budi, B.
PY  - 2021
TI  - Pengaruh Jam Belajar
JO  - Jurnal Pendidikan
SP  - 45
UR  - https://example.com/artikel
ER  - 

TY  - BOOK
AU  - Gunawan
PY  - 2019
TI  - Statistik Terapan
PB  - Erlangga
ER  - 
`;

describe("parseBibTeX", () => {
  it("dua entri; penulis pertama, sumber, doi → url", () => {
    const items = parseBibTeX(BIB);
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      author: "Sugiyono",
      year: 2020,
      title: "Metode Penelitian Kuantitatif",
      source: "Alfabeta",
      page: "187--200",
      url: null,
    });
    expect(items[1]).toMatchObject({
      author: "Creswell, J. W.",
      year: 2018,
      title: "Research Design",
      source: "SAGE Publications",
      url: "https://doi.org/10.4135/9781529714293",
    });
  });

  it("entri tanpa judul/tahun dilewati; bukan bib → []", () => {
    expect(parseBibTeX("@misc{x,\n author = {A}\n}")).toEqual([]);
    expect(parseBibTeX("teks biasa")).toEqual([]);
  });
});

describe("parseRIS", () => {
  it("dua record; AU pertama, PY, JO/PB, UR", () => {
    const items = parseRIS(RIS);
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      author: "Ramadhan, A.",
      year: 2021,
      title: "Pengaruh Jam Belajar",
      source: "Jurnal Pendidikan",
      page: "45",
      url: "https://example.com/artikel",
    });
    expect(items[1]).toMatchObject({
      author: "Gunawan",
      year: 2019,
      title: "Statistik Terapan",
      source: "Erlangga",
      url: null,
    });
  });
});

describe("parseReferensi", () => {
  it("deteksi BibTeX & RIS; kosong/teks bebas → []", () => {
    expect(parseReferensi(BIB).items).toHaveLength(2);
    expect(parseReferensi(RIS).items).toHaveLength(2);
    expect(parseReferensi("   ")).toEqual({ items: [] });
    expect(parseReferensi("halo dunia").items).toEqual([]);
  });
});

describe("saringReferensiBaru", () => {
  it("buang yang sudah ada (case-insensitive) + dedupe dalam satu impor", () => {
    const quotes = [{ author: "Sugiyono", year: 2020, title: "Metode Penelitian Kuantitatif" }];
    const items = [
      { author: "sugiyono", year: 2020, title: "metode penelitian kuantitatif" },
      { author: "Gunawan", year: 2019, title: "Statistik Terapan" },
      { author: "Gunawan", year: 2019, title: "Statistik Terapan" },
    ];
    expect(saringReferensiBaru(items, quotes)).toEqual([{ author: "Gunawan", year: 2019, title: "Statistik Terapan" }]);
  });
});
