import { describe, it, expect } from "vitest";
import { parseDeadlines, wib } from "../src/lib/deadline.js";

const NOW = wib(2026, 12, 23, 20, 57); // Rabu, 23 Des 2026 20:57 WIB
const satu = (text) => parseDeadlines(text, NOW)[0];

describe("parseDeadlines", () => {
  it("besok jam 23.59", () => {
    const t = satu("Tugas makalah statistika besok jam 23.59");
    expect(t.title).toBe("Tugas makalah statistika");
    expect(t.due_at).toBe(wib(2026, 12, 24, 23, 59));
  });

  it("tanggal dd/mm", () => {
    const t = satu("UTS Algoritma 24/12");
    expect(t.title).toBe("UTS Algoritma");
    expect(t.due_at).toBe(wib(2026, 12, 24));
  });

  it("lusa", () => {
    const t = satu("Jurnal refleksi lusa");
    expect(t.due_at).toBe(wib(2026, 12, 25));
    expect(t.title).toBe("Jurnal refleksi");
  });

  it("N hari lagi + jam", () => {
    const t = satu("Presentasi kelompok 3 hari lagi jam 10.00");
    expect(t.title).toBe("Presentasi kelompok");
    expect(t.due_at).toBe(wib(2026, 12, 26, 10, 0));
  });

  it("nama hari (jumat)", () => {
    const t = satu("Revisi bab 2 jumat");
    expect(t.due_at).toBe(wib(2026, 12, 25));
    expect(t.title).toBe("Revisi bab 2");
  });

  it("minggu depan", () => {
    expect(satu("Kuis minggu depan").due_at).toBe(wib(2026, 12, 30));
  });

  it("tanggal bulan dengan tahun", () => {
    const t = satu("Makalah 5 Januari 2027");
    expect(t.due_at).toBe(wib(2027, 1, 5));
    expect(t.title).toBe("Makalah");
  });

  it("tanggal tanpa tahun yang sudah lewat → tahun depan", () => {
    expect(satu("Latihan 1 Januari").due_at).toBe(wib(2027, 1, 1));
  });

  it("tanpa tanggal → due_at null", () => {
    const t = satu("Baca bab 3");
    expect(t.due_at).toBeNull();
    expect(t.title).toBe("Baca bab 3");
  });

  it("beberapa baris + bullet", () => {
    const list = parseDeadlines("- Tugas A besok\n• Kuis B lusa\n\n3. Baca C", NOW);
    expect(list.map((t) => t.title)).toEqual(["Tugas A", "Kuis B", "Baca C"]);
    expect(list[0].due_at).toBe(wib(2026, 12, 24));
    expect(list[2].due_at).toBeNull();
  });
});
