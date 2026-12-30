import { describe, it, expect } from "vitest";
import { babDariJudul, buatDocxNaskah, pecahBabDocx } from "../src/lib/docx.js";

describe("babDariJudul", () => {
  it("romawi dan angka 1–5 dikenali", () => {
    expect(babDariJudul("BAB I PENDAHULUAN")).toBe("bab1");
    expect(babDariJudul("BAB II TINJAUAN PUSTAKA")).toBe("bab2");
    expect(babDariJudul("BAB 3 METODE PENELITIAN")).toBe("bab3");
    expect(babDariJudul("BAB IV")).toBe("bab4");
    expect(babDariJudul("bab v penutup")).toBe("bab5");
  });

  it("bukan judul bab → null", () => {
    expect(babDariJudul("BAB VI PENUTUP")).toBeNull();
    expect(babDariJudul("Bab 9")).toBeNull();
    expect(babDariJudul("Ini bab 1 bukan judul")).toBeNull();
    expect(babDariJudul("")).toBeNull();
    expect(babDariJudul(null)).toBeNull();
    expect(babDariJudul(`BAB I ${"x".repeat(120)}`)).toBeNull();
  });
});

describe("pecahBabDocx", () => {
  it("memetakan bab + menaruh abstark/kata pengantar ke chapter umum", () => {
    const teks = [
      "ABSTRAK",
      "Penelitian ini membahas jam belajar.",
      "",
      "BAB I PENDAHULUAN",
      "Latar belakang masalah.",
      "Rumusan masalah.",
      "",
      "BAB II TINJAUAN PUSTAKA",
      "Landasan teori.",
    ].join("\n");
    const h = pecahBabDocx(teks);
    expect(h.adaJudul).toBe(true);
    expect(h.bab).toEqual([
      { chapter: "umum", body: "ABSTRAK\nPenelitian ini membahas jam belajar." },
      { chapter: "bab1", body: "Latar belakang masalah.\nRumusan masalah." },
      { chapter: "bab2", body: "Landasan teori." },
    ]);
  });

  it("tanpa judul BAB → adaJudul false dan teks utuh", () => {
    const h = pecahBabDocx("Hanya paragraf biasa.\r\nBaris dua.");
    expect(h.adaJudul).toBe(false);
    expect(h.bab).toEqual([]);
    expect(h.teks).toBe("Hanya paragraf biasa.\nBaris dua.");
  });

  it("judul bab kosong isi dilewati; tidak error untuk null", () => {
    const h = pecahBabDocx("BAB I\nBAB II\nIsi bab dua.");
    expect(h.bab).toEqual([{ chapter: "bab2", body: "Isi bab dua." }]);
    expect(pecahBabDocx(null)).toEqual({ adaJudul: false, bab: [], teks: "" });
  });
});

describe("buatDocxNaskah", () => {
  it("menghasilkan Blob .docx (arsip ZIP PK) dengan isi naskah dan daftar pustaka", async () => {
    const project = {
      title: "Skripsi Uji",
      naskah: [
        { chapter: "bab1", body: "Paragraf satu.\n\nParagraf dua." },
        { chapter: "bab2", body: "" },
      ],
    };
    const quotes = [{ author: "Sugiyono", year: 2020, title: "Metode Penelitian", source: "Alfabeta", page: "1", url: null }];
    const blob = await buatDocxNaskah(project, quotes);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.size).toBeGreaterThan(1000);
    const bytes = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
    expect(String.fromCharCode(bytes[0], bytes[1])).toBe("PK");
  });

  it("tetap membuat dokumen untuk proyek tanpa naskah & tanpa kutipan", async () => {
    const blob = await buatDocxNaskah({ title: "", naskah: [] }, []);
    expect(blob.size).toBeGreaterThan(500);
  });
});
