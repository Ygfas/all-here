import { describe, it, expect } from "vitest";
import { validasiKutipan, formatDaftarPustaka, sitasiDalamTeks, formatBibTeX } from "../src/lib/kutipan.js";

const isi = (extra = {}) => ({
  text: "  Uji t membandingkan dua rata-rata.  ",
  author: "  Sugiyono ",
  year: "2020",
  title: " Metode Penelitian Kuantitatif ",
  ...extra,
});

describe("validasiKutipan", () => {
  it("valid minimal → field opsional jadi null, di-trim", () => {
    expect(validasiKutipan(isi())).toEqual({
      kutipan: {
        text: "Uji t membandingkan dua rata-rata.",
        author: "Sugiyono",
        year: 2020,
        title: "Metode Penelitian Kuantitatif",
        source: null,
        page: null,
        url: null,
        chapter: "umum",
      },
    });
  });

  it("chapter: valid → dipakai, tidak dikenal → error", () => {
    expect(validasiKutipan(isi({ chapter: "bab2" })).kutipan.chapter).toBe("bab2");
    expect(validasiKutipan(isi({ chapter: "" })).kutipan.chapter).toBe("umum");
    expect(validasiKutipan(isi({ chapter: "bab9" })).error).toMatch(/Bab/);
    expect(validasiKutipan(isi({ chapter: 1 })).error).toMatch(/Bab/);
  });

  it("valid lengkap", () => {
    const r = validasiKutipan(
      isi({ source: " Alfabeta ", page: " 187 ", url: " https://contoh.id/a " }),
    );
    expect(r.kutipan).toMatchObject({ source: "Alfabeta", page: "187", url: "https://contoh.id/a" });
  });

  it("tolak field wajib kosong", () => {
    expect(validasiKutipan(isi({ text: "   " })).error).toMatch(/Kutipan wajib/);
    expect(validasiKutipan(isi({ author: "" })).error).toMatch(/Penulis wajib/);
    expect(validasiKutipan(isi({ title: "" })).error).toMatch(/Judul/);
  });

  it("tolak tahun tidak masuk akal", () => {
    for (const year of ["", "20", "20201", "2020.5", "abc", null, true]) {
      expect(validasiKutipan(isi({ year })).error).toMatch(/Tahun/);
    }
  });

  it("tolak url berbahaya & field kepanjangan", () => {
    expect(validasiKutipan(isi({ url: "javascript:alert(1)" })).error).toMatch(/Tautan/);
    expect(validasiKutipan(isi({ page: "x".repeat(21) })).error).toMatch(/Halaman/);
    expect(validasiKutipan(isi({ source: "x".repeat(201) })).error).toMatch(/Sumber/);
    expect(validasiKutipan(isi({ text: "x".repeat(1001) })).error).toMatch(/Kutipan/);
  });

  it("referensi: true → teks boleh kosong (tetap wajib penulis/judul/tahun)", () => {
    const r = validasiKutipan(isi({ text: "", referensi: true }));
    expect(r.kutipan).toMatchObject({ text: "", author: "Sugiyono", year: 2020 });
    expect(validasiKutipan(isi({ text: "", referensi: false })).error).toMatch(/Kutipan/);
    expect(validasiKutipan(isi({ text: "x".repeat(1001), referensi: true })).error).toMatch(/Kutipan/);
  });
});

describe("formatDaftarPustaka", () => {
  it("kosong → string kosong", () => {
    expect(formatDaftarPustaka([])).toBe("");
  });

  it("urut abjad, sumber & url ditambahkan, titik tidak dobel", () => {
    const quotes = [
      { author: "Sugiyono", year: 2020, title: "Metode Penelitian Kuantitatif", source: "Alfabeta", url: null },
      {
        author: "Creswell, J. W.",
        year: 2018,
        title: "Research Design?",
        source: null,
        url: "https://contoh.id/buku",
      },
    ];
    expect(formatDaftarPustaka(quotes)).toBe(
      "Creswell, J. W. (2018). Research Design? https://contoh.id/buku\nSugiyono. (2020). Metode Penelitian Kuantitatif. Alfabeta.",
    );
  });

  it("sumber sama (beda kapital) → satu entri", () => {
    const quotes = [
      { author: "Sugiyono", year: 2020, title: "Metode Penelitian", source: null, url: null },
      { author: "sugiyono", year: 2020, title: "metode penelitian", source: "Alfabeta", url: null },
    ];
    expect(formatDaftarPustaka(quotes)).toBe("Sugiyono. (2020). Metode Penelitian.");
  });

  it("tahun beda tetap dua entri, urut tahun", () => {
    const quotes = [
      { author: "Sugiyono", year: 2021, title: "Metode", source: null, url: null },
      { author: "Sugiyono", year: 2013, title: "Statistik", source: null, url: null },
    ];
    expect(formatDaftarPustaka(quotes).split("\n")).toEqual([
      "Sugiyono. (2013). Statistik.",
      "Sugiyono. (2021). Metode.",
    ]);
  });

  it("gaya chicago & ieee", () => {
    const quotes = [
      { author: "Sugiyono", year: 2020, title: "Metode Penelitian", source: "Alfabeta", url: null },
      { author: "Creswell, J. W.", year: 2018, title: "Research Design", source: null, url: "https://contoh.id/b" },
    ];
    expect(formatDaftarPustaka(quotes, "chicago").split("\n")).toEqual([
      "Creswell, J. W. Research Design. 2018. https://contoh.id/b",
      "Sugiyono. Metode Penelitian. Alfabeta, 2020.",
    ]);
    expect(formatDaftarPustaka(quotes, "ieee").split("\n")).toEqual([
      '[1] Creswell, J. W., "Research Design," 2018. https://contoh.id/b',
      '[2] Sugiyono, "Metode Penelitian," Alfabeta, 2020.',
    ]);
    expect(formatDaftarPustaka(quotes, "lain")).toBe(formatDaftarPustaka(quotes));
  });
});

describe("sitasiDalamTeks", () => {
  const quotes = [
    { author: "Sugiyono", year: 2020, title: "Metode Penelitian" },
    { author: "Creswell, J. W.", year: 2018, title: "Research Design" },
  ];

  it("apa, chicago, ieee (nomor ikut urutan daftar pustaka)", () => {
    expect(sitasiDalamTeks(quotes, quotes[0])).toBe("(Sugiyono, 2020)");
    expect(sitasiDalamTeks(quotes, quotes[1])).toBe("(Creswell, 2018)");
    expect(sitasiDalamTeks(quotes, quotes[0], "chicago")).toBe("(Sugiyono 2020)");
    expect(sitasiDalamTeks(quotes, quotes[1], "ieee")).toBe("[1]");
    expect(sitasiDalamTeks(quotes, quotes[0], "ieee")).toBe("[2]");
  });

  it("et al. & & → nama pertama saja", () => {
    expect(sitasiDalamTeks(quotes, { author: "Ramadhan et al.", year: 2021 })).toBe("(Ramadhan, 2021)");
    expect(sitasiDalamTeks(quotes, { author: "Creswell & Creswell", year: 2018 })).toBe("(Creswell, 2018)");
  });
});

describe("formatBibTeX", () => {
  it("article/book/misc + doi, unik, key bentrok dapat sufiks a/b", () => {
    const quotes = [
      {
        author: "Sugiyono",
        year: 2020,
        title: "Metode Penelitian",
        source: "Alfabeta",
        page: "187",
        url: null,
      },
      {
        author: "Creswell, J. W.",
        year: 2018,
        title: "Research Design",
        source: "SAGE",
        page: null,
        url: "https://doi.org/10.1000/xyz",
      },
      {
        author: "Sugiyono",
        year: 2020,
        title: "Metode Penelitian",
        source: "Alfabeta",
        page: "187",
        url: null,
      },
      {
        author: "Badan Pusat Statistik",
        year: 2021,
        title: "Statistik Indonesia",
        source: null,
        page: null,
        url: "https://bps.go.id/a",
      },
    ];
    const out = formatBibTeX(quotes);
    expect(out).toContain("@article{creswell2018,\n  author = {Creswell, J. W.},\n  title = {Research Design},\n  year = {2018},\n  journal = {SAGE},\n  url = {https://doi.org/10.1000/xyz},\n  doi = {10.1000/xyz}\n}");
    expect(out).toContain("@article{sugiyono2020,");
    expect(out).toContain('@misc{badanpusatstatistik2021');
    expect(out).toContain("url = {https://bps.go.id/a}");
    expect(out.match(/@article\{/g)).toHaveLength(2);
    // sumber sama → satu entri
    expect(out.match(/Metode Penelitian/g)).toHaveLength(1);
  });

  it("key sama (beda judul) dapat sufiks a & b; tanpa url/source → @book", () => {
    const out = formatBibTeX([
      { author: "Sugiyono", year: 2020, title: "Buku A", source: null, url: null },
      { author: "Sugiyono", year: 2020, title: "Buku B", source: null, url: null },
    ]);
    expect(out).toContain("@book{sugiyono2020a,");
    expect(out).toContain("@book{sugiyono2020b,");
  });
});
