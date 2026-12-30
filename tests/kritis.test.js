import { describe, it, expect } from "vitest";
import { analisisKritis } from "../src/lib/kritis.js";

const naskah = (chapter, body) => [{ chapter, body }];

describe("analisisKritis", () => {
  it("naskah kosong: skor 0 dan semua bab dilaporkan kosong", () => {
    const h = analisisKritis({ naskah: [] });
    expect(h.skor).toBe(0);
    expect(h.totalKata).toBe(0);
    expect(h.ringkas.babKosong).toEqual(["bab1", "bab2", "bab3", "bab4", "bab5"]);
    expect(h.temuan[0].kode).toBe("bab-kosong");
  });

  it("bab mengikuti daftar chapters (makalah tidak dihukum bab4–5)", () => {
    const h = analisisKritis({
      naskah: naskah("bab1", "Penelitian ini membahas cara mahasiswa mengatur waktu belajar di kampus."),
      chapters: ["bab1", "bab2", "bab3"],
    });
    expect(h.ringkas.babKosong).toEqual(["bab2", "bab3"]);
  });

  it("naskah rapi tanpa masalah: skor 100, tanpa temuan", () => {
    const h = analisisKritis({
      naskah: naskah("bab1", "Penelitian ini membahas cara mahasiswa mengatur waktu belajar di kampus."),
      chapters: ["bab1"],
    });
    expect(h.skor).toBe(100);
    expect(h.temuan).toEqual([]);
  });

  it("klaim tanpa sitasi terdeteksi; klaim bersitasi aman", () => {
    const tanpa = analisisKritis({
      naskah: naskah("bab2", "Hasil analisis menunjukkan bahwa jam belajar meningkatkan nilai mahasiswa secara signifikan."),
      chapters: ["bab2"],
    });
    expect(tanpa.ringkas.klaimTanpaSitasi).toBe(1);
    expect(tanpa.skor).toBe(92);
    expect(tanpa.temuan[0].kode).toBe("klaim-tanpa-sitasi");
    expect(tanpa.temuan[0].contoh[0].teks).toMatch(/jam belajar/);

    const bersitasi = analisisKritis({
      naskah: naskah("bab2", "Hasil penelitian menunjukkan bahwa jam belajar berpengaruh signifikan (Sugiyono, 2020)."),
      quotes: [{ author: "Sugiyono", year: 2020, title: "Metode" }],
      chapters: ["bab2"],
    });
    expect(bersitasi.ringkas.klaimTanpaSitasi).toBe(0);
    expect(bersitasi.skor).toBe(100);
    expect(bersitasi.temuan).toEqual([]);
  });

  it("klaim sebab-akibat tanpa angka/sitasi terdeteksi", () => {
    const h = analisisKritis({
      naskah: naskah("bab2", "Mahasiswa sering begadang karena terlalu banyak bermain gim."),
      chapters: ["bab2"],
    });
    expect(h.ringkas.kausalTanpaBukti).toBe(1);
    expect(h.temuan.map((t) => t.kode)).toContain("kausal-tanpa-bukti");

    const denganAngka = analisisKritis({
      naskah: naskah("bab2", "Sebanyak 60% mahasiswa begadang karena bermain gim."),
      chapters: ["bab2"],
    });
    expect(denganAngka.ringkas.kausalTanpaBukti).toBe(0);
  });

  it("kata lemah dihitung dan contoh kalimat dikembalikan", () => {
    const h = analisisKritis({
      naskah: naskah("bab2", "Jelas bahwa kebijakan kampus ini sangat membantu dan selalu dipuji."),
      chapters: ["bab2"],
    });
    expect(h.ringkas.kataLemah).toBe(3);
    expect(h.skor).toBe(94);
    expect(h.temuan.find((t) => t.kode === "kata-lemah").contoh[0].teks).toMatch(/sangat/);
  });

  it("paragraf lebih dari 200 kata dilaporkan", () => {
    const h = analisisKritis({
      naskah: naskah("bab2", `${Array(210).fill("kampus").join(" ")}.`),
      chapters: ["bab2"],
    });
    expect(h.ringkas.paragrafPanjang).toBe(1);
    expect(h.temuan.map((t) => t.kode)).toContain("paragraf-panjang");
  });

  it("sitasi naskah yang tidak ada di daftar pustaka terdeteksi + referensi tak dikutip", () => {
    const h = analisisKritis({
      naskah: naskah("bab2", "Hasil penelitian menunjukkan peningkatan kinerja (Smith, 2019)."),
      quotes: [{ author: "Jones", year: 2020, title: "Buku" }],
      chapters: ["bab2"],
    });
    expect(h.ringkas.tanpaEntri).toBe(1);
    expect(h.ringkas.takDikutip).toBe(1);
    expect(h.skor).toBe(96);
    const kode = h.temuan.map((t) => t.kode);
    expect(kode).toContain("sitasi-tanpa-entri");
    expect(kode).toContain("referensi-tak-dikutip");
  });

  it("tidak salah menandai kata yang mirip (menjelaskan, kepastian)", () => {
    const h = analisisKritis({
      naskah: naskah("bab2", "Buku ini menjelaskan kepastian hasil dengan rincian yang panjang dan terukur."),
      chapters: ["bab2"],
    });
    expect(h.ringkas.kataLemah).toBe(0);
  });

  it("tidak memutasi input", () => {
    const masukan = {
      naskah: [{ chapter: "bab1", body: "Hasil menunjukkan peningkatan (Smith, 2019)." }],
      quotes: [{ author: "Smith", year: 2019, title: "X" }],
      chapters: ["bab1"],
    };
    const sebelum = JSON.stringify(masukan);
    analisisKritis(masukan);
    expect(JSON.stringify(masukan)).toBe(sebelum);
  });

  it("batasi contoh maksimal 5 per temuan", () => {
    const kalimat = Array(8)
      .fill("Hasil menunjukkan bahwa program ini efektif dan meningkatkan capaian mahasiswa.")
      .join(" ");
    const h = analisisKritis({ naskah: naskah("bab2", kalimat), chapters: ["bab2"] });
    expect(h.ringkas.klaimTanpaSitasi).toBeGreaterThan(5);
    expect(h.temuan[0].contoh.length).toBeLessThanOrEqual(5);
  });
});
