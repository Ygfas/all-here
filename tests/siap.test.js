import { describe, it, expect } from "vitest";
import { skorKesiapan } from "../src/lib/siap.js";
import { wib } from "../src/lib/deadline.js";

const NOW = wib(2026, 12, 24, 10, 0);
const doc = (kind, status) => ({ kind, status });

describe("skorKesiapan", () => {
  it("proyek kosong → 30 (revisi 20 + tenggat 10)", () => {
    const s = skorKesiapan({}, NOW);
    expect(s.skor).toBe(30);
    expect(s.label).toBe("Masih jauh");
    expect(s.rincian).toEqual([
      { label: "Bab final", poin: 0, maks: 40 },
      { label: "Checklist struktur", poin: 0, maks: 20 },
      { label: "Revisi bimbingan", poin: 20, maks: 20 },
      { label: "Milestone", poin: 0, maks: 10 },
      { label: "Tenggat terkendali", poin: 10, maks: 10 },
    ]);
  });

  it("semua lengkap → 100 Siap sidang", () => {
    const checklist = [
      ...Array.from({ length: 5 }, (_, idx) => ({ kind: "bab1", idx, done: true })),
      ...Array.from({ length: 4 }, (_, idx) => ({ kind: "bab2", idx, done: true })),
      ...Array.from({ length: 4 }, (_, idx) => ({ kind: "bab3", idx, done: true })),
      ...Array.from({ length: 3 }, (_, idx) => ({ kind: "bab4", idx, done: true })),
      ...Array.from({ length: 2 }, (_, idx) => ({ kind: "bab5", idx, done: true })),
    ];
    const project = {
      documents: ["bab1", "bab2", "bab3", "bab4", "bab5"].map((k) => doc(k, "final")),
      checklist,
      revisions: [{ done: true }],
      milestones: [{ done: true }],
      tasks: [
        { done: false, due_at: NOW + 86400000 },
        { done: true, due_at: NOW - 86400000 },
      ],
    };
    const s = skorKesiapan(project, NOW);
    expect(s.skor).toBe(100);
    expect(s.label).toBe("Siap sidang");
  });

  it("parsial + tenggat terlambat mengurangi 5 per item (maks 10)", () => {
    const project = {
      documents: [doc("bab1", "final"), doc("bab2", "final"), doc("bab3", "revisi")],
      checklist: [{ kind: "bab1", idx: 0, done: true }],
      revisions: [{ done: true }, { done: false }],
      milestones: [{ done: false }, { done: false }],
      tasks: [
        { done: false, due_at: NOW - 1000 },
        { done: false, due_at: NOW - 2000 },
        { done: false, due_at: NOW - 3000 },
      ],
    };
    const s = skorKesiapan(project, NOW);
    expect(s.rincian.map((r) => r.poin)).toEqual([16, 1, 10, 0, 0]);
    expect(s.skor).toBe(27);
    expect(s.label).toBe("Masih jauh");
  });

  it("label Hampir siap di rentang 50–79", () => {
    const project = {
      documents: [doc("bab1", "final"), doc("bab2", "final"), doc("bab3", "final")],
      checklist: [{ kind: "bab1", idx: 0, done: true }],
      revisions: [],
      milestones: [{ done: true }],
      tasks: [],
    };
    const s = skorKesiapan(project, NOW);
    expect(s.skor).toBe(65);
    expect(s.label).toBe("Hampir siap");
  });
});
