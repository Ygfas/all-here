import { describe, it, expect } from "vitest";
import { daftarTenggat, dataLaporan } from "../src/lib/laporan.js";
import { wib } from "../src/lib/deadline.js";

const NOW = wib(2026, 12, 24, 10, 0);

describe("daftarTenggat", () => {
  it("buang selesai, urut tanggal, tanpa tenggat di akhir", () => {
    const tasks = [
      { id: 1, title: "Tanpa", due_at: null, done: false },
      { id: 2, title: "Selesai", due_at: wib(2026, 12, 20), done: true },
      { id: 3, title: "Lambat", due_at: wib(2026, 12, 26), done: false },
      { id: 4, title: "Cepat", due_at: wib(2026, 12, 25), done: false },
    ];
    expect(daftarTenggat(tasks).map((t) => t.title)).toEqual(["Cepat", "Lambat", "Tanpa"]);
  });
});

describe("dataLaporan", () => {
  it("memisah revisi + format tanggal + hitungan", () => {
    const project = {
      title: "Skripsi Uji",
      documents: [{ kind: "bab1", status: "draf", chunks: 2, title: "Bab 1", pages: 1 }],
      tasks: [{ title: "Kumpul", due_at: wib(2026, 12, 30), done: false }],
      revisions: [
        { chapter: "bab1", note: "A", done: false },
        { chapter: "bab2", note: "B", done: true },
      ],
      milestones: [{ title: "Sidang", due_at: null, done: false }],
      quotes: [{ author: "Sugiyono", year: 2020, title: "X" }],
    };
    const data = dataLaporan(project, NOW);
    expect(data.tanggal).toBe("24 Des 2026");
    expect(data.judul).toBe("Skripsi Uji");
    expect(data.revisiTerbuka.map((r) => r.note)).toEqual(["A"]);
    expect(data.revisiSelesai.map((r) => r.note)).toEqual(["B"]);
    expect(data.tenggat.map((t) => t.title)).toEqual(["Kumpul"]);
    expect(data.milestones).toHaveLength(1);
    expect(data.babKosong).toEqual(["Bab 2", "Bab 3", "Bab 4", "Bab 5"]);
    expect(data.jumlahKutipan).toBe(1);
    expect(data.langkah).toContain("Selesaikan revisi");
  });

  it("proyek kosong tidak error", () => {
    const data = dataLaporan({}, NOW);
    expect(data.judul).toBe("Proyek");
    expect(data.jumlahKutipan).toBe(0);
    expect(data.tenggat).toEqual([]);
    expect(data.revisiTerbuka).toEqual([]);
  });
});
