import { describe, it, expect } from "vitest";
import { rapikanKode, ringkasKoding, matriksKoding, formatKodingMarkdown } from "../src/lib/koding.js";
import { hitungKata, rapikanNaskah, ringkasNaskah, formatNaskahMarkdown, naskahKeHtml, sisipTeks, cekSitasiNaskah } from "../src/lib/naskah.js";
import { barisTindakLanjut, rapikanPertemuan, pertemuanKeIcsItems } from "../src/lib/pertemuan.js";

const items = [
  { id: "a1", code: "Motivasi", quote: "Saya ingin lulus tepat waktu", source: "Wawancara 1", theme: "Faktor internal" },
  { id: "a2", code: "Motivasi", quote: "Ingin membanggakan orang tua", source: "Wawancara 2", theme: "Faktor internal" },
  { id: "a3", code: "Biaya", quote: "Uang kuliah mahal", source: "Wawancara 1", theme: "Faktor eksternal" },
  { id: "a4", code: "Biaya", quote: "Bekerja sambil kuliah", source: null, theme: null },
];

describe("koding", () => {
  it("rapikanKode validasi", () => {
    expect(rapikanKode({ code: " Tema ", quote: " isi ", source: "", theme: "X" })).toEqual({
      code: "Tema",
      quote: "isi",
      source: null,
      theme: "X",
    });
    expect(rapikanKode({ code: "", quote: "x" }).error).toMatch(/Kode/);
    expect(rapikanKode({ code: "a", quote: "" }).error).toMatch(/Kutipan/);
    expect(rapikanKode({ code: "a", quote: "x".repeat(2001) }).error).toMatch(/2.000/);
  });

  it("ringkasKoding grup tema→kode urut", () => {
    const r = ringkasKoding(items);
    expect(r.map((g) => g.theme)).toEqual(["Faktor eksternal", "Faktor internal", "Tanpa tema"]);
    expect(r.find((g) => g.theme === "Faktor internal").kode[0]).toMatchObject({ code: "Motivasi", jumlah: 2 });
    expect(r.reduce((s, g) => s + g.jumlah, 0)).toBe(4);
  });

  it("matriks tema × sumber", () => {
    const m = matriksKoding(items);
    expect(m.kolom).toEqual(["Tanpa sumber", "Wawancara 1", "Wawancara 2"]);
    expect(m.baris.find((b) => b.theme === "Faktor internal").sel).toEqual({ "Wawancara 1": 1, "Wawancara 2": 1 });
  });

  it("formatKodingMarkdown", () => {
    const md = formatKodingMarkdown(items);
    expect(md).toContain("## Tema: Faktor internal (2 kutipan)");
    expect(md).toContain('### Motivasi (2)');
    expect(md).toContain('"Saya ingin lulus tepat waktu" (Wawancara 1)');
    expect(formatKodingMarkdown([])).toBe("");
  });
});

describe("naskah", () => {
  it("hitungKata & rapikanNaskah", () => {
    expect(hitungKata("  satu  dua\n tiga ")).toBe(3);
    expect(hitungKata("")).toBe(0);
    expect(rapikanNaskah({ chapter: "bab1", body: "isi", target: "1000" })).toEqual({ chapter: "bab1", body: "isi", target: 1000 });
    expect(rapikanNaskah({ chapter: "bab9", body: "" }).error).toMatch(/Bab/);
    expect(rapikanNaskah({ chapter: "bab1", body: "", target: -1 }).error).toMatch(/Target/);
  });

  it("ringkasNaskah + formatNaskahMarkdown + naskahKeHtml", () => {
    const project = {
      title: "Skripsi Uji",
      naskah: [
        { chapter: "bab1", body: "satu dua tiga empat", target: 10 },
        { chapter: "bab3", body: "isi bab tiga", target: 0 },
      ],
    };
    const r = ringkasNaskah(project);
    expect(r.perBab.find((b) => b.chapter === "bab1")).toMatchObject({ kata: 4, target: 10, persen: 40, terisi: true });
    expect(r.totalKata).toBe(7);
    const md = formatNaskahMarkdown(project);
    expect(md).toContain("# Skripsi Uji");
    expect(md).toContain("## Bab 1\n\nsatu dua tiga empat");
    expect(md).not.toContain("## Bab 2");
    const html = naskahKeHtml(project);
    expect(html).toContain("<h1>Bab 1</h1>");
    expect(html).toContain("<p>isi bab tiga</p>");
  });

  it("sisipTeks di kursor + daftar pustaka ikut ekspor", () => {
    expect(sisipTeks("Halo dunia", " (Sugiyono, 2020)", 4)).toBe("Halo (Sugiyono, 2020) dunia");
    expect(sisipTeks("abc", "X", 99)).toBe("abcX");
    const project = {
      title: "Skripsi Uji",
      naskah: [{ chapter: "bab1", body: "Menurut Sugiyono (2020) data itu penting.", target: 0 }],
      quotes: [{ author: "Sugiyono", year: 2020, title: "Metode Penelitian", source: "Alfabeta", url: null }],
    };
    const md = formatNaskahMarkdown(project, project.quotes);
    expect(md).toContain("## Daftar Pustaka");
    expect(md).toContain("Sugiyono. (2020). Metode Penelitian. Alfabeta.");
    const html = naskahKeHtml(project, project.quotes);
    expect(html).toContain("Daftar Pustaka");
    // cek sitasi naskah: Sugiyono (2020) cocok dengan daftar pustaka
    const cek = cekSitasiNaskah(project);
    expect(cek.jumlahSitasi).toBeGreaterThanOrEqual(1);
    expect(cek.tanpaEntri).toHaveLength(0);
    expect(cek.takDikutip).toHaveLength(0);
  });
});

describe("pertemuan", () => {
  it("barisTindakLanjut buang bullet & kosong", () => {
    expect(barisTindakLanjut("1. Perbaiki bab 1\n- Tambah jurnal\n\n* Cek data")).toEqual([
      "Perbaiki bab 1",
      "Tambah jurnal",
      "Cek data",
    ]);
  });

  it("rapikanPertemuan validasi & ICS items", () => {
    const r = rapikanPertemuan({ dateAt: 1700000000000, agenda: " Bahas bab 1 ", hasil: "ok", tindakLanjut: "" });
    expect(r).toEqual({ dateAt: 1700000000000, agenda: "Bahas bab 1", hasil: "ok", tindakLanjut: null });
    expect(rapikanPertemuan({ dateAt: "x", agenda: "a" }).error).toMatch(/Tanggal/);
    expect(rapikanPertemuan({ dateAt: 1700000000000, agenda: "" }).error).toMatch(/Agenda/);
    expect(pertemuanKeIcsItems([{ id: "p1", agenda: "Bahas", dateAt: 5 }])).toEqual([
      { id: "p1", title: "Bimbingan: Bahas", due_at: 5 },
    ]);
  });
});
