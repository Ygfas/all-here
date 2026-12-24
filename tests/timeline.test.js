import { describe, it, expect } from "vitest";
import { labelMilestone, templateMilestone } from "../src/lib/timeline.js";
import { progresBab, tanggalWIB } from "../src/lib/skripsi.js";
import { wib } from "../src/lib/deadline.js";

const NOW = wib(2026, 12, 24, 10, 0); // Kamis, 24 Des 2026 10:00 WIB

describe("progresBab", () => {
  it("tanpa berkas → semua null", () => {
    expect(progresBab([]).map((b) => [b.label, b.status])).toEqual([
      ["Bab 1", null],
      ["Bab 2", null],
      ["Bab 3", null],
      ["Bab 4", null],
      ["Bab 5", null],
    ]);
  });

  it("status tertinggi menang, kind lain & status asing diabaikan/dianggap draf", () => {
    const docs = [
      { kind: "bab1", status: "draf" },
      { kind: "bab1", status: "final" },
      { kind: "bab2", status: "revisi" },
      { kind: "bab4", status: "ngawur" },
      { kind: "lainnya", status: "final" },
    ];
    expect(progresBab(docs).map((b) => b.status)).toEqual(["final", "revisi", null, "draf", null]);
  });
});

describe("tanggalWIB", () => {
  it("format tanggal WIB", () => {
    expect(tanggalWIB(NOW)).toBe("24 Des 2026");
  });
});

describe("templateMilestone", () => {
  it("7 item mundur dari tanggal sidang", () => {
    const sidang = wib(2027, 1, 10);
    const t = templateMilestone(sidang);
    expect(t.map((m) => m.title)).toEqual([
      "Seminar proposal",
      "Bab 1 selesai",
      "Bab 2 selesai",
      "Bab 3 selesai",
      "Bab 4 selesai",
      "Bab 5 selesai",
      "Sidang skripsi",
    ]);
    expect(t[0].due_at).toBe(sidang - 100 * 86400000);
    expect(t[5].due_at).toBe(sidang - 14 * 86400000);
    expect(t[6].due_at).toBe(sidang);
  });
});

describe("labelMilestone", () => {
  it("selesai menang atas tanggal", () => {
    expect(labelMilestone(wib(2026, 12, 20), true, NOW)).toEqual({ teks: "selesai", tone: "green" });
  });

  it("tanpa tanggal", () => {
    expect(labelMilestone(null, false, NOW)).toEqual({ teks: "tanpa tanggal", tone: "slate" });
  });

  it("terlambat / hari ini / n hari lagi / jauh", () => {
    expect(labelMilestone(wib(2026, 12, 20), false, NOW)).toEqual({
      teks: "terlambat 4 hari · 20 Des 2026",
      tone: "red",
    });
    expect(labelMilestone(wib(2026, 12, 24), false, NOW)).toEqual({ teks: "hari ini · 24 Des 2026", tone: "amber" });
    expect(labelMilestone(wib(2026, 12, 26), false, NOW)).toEqual({ teks: "2 hari lagi · 26 Des 2026", tone: "cyan" });
    expect(labelMilestone(wib(2027, 1, 10), false, NOW)).toEqual({ teks: "10 Jan 2027", tone: "slate" });
  });
});
