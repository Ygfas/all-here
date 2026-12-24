import { describe, it, expect } from "vitest";
import { CHECKLIST, TOTAL_CHECKLIST, itemValid, ringkasChecklist } from "../src/lib/checklist.js";

describe("checklist", () => {
  it("total butir = 18, 5 bab", () => {
    expect(Object.keys(CHECKLIST)).toEqual(["bab1", "bab2", "bab3", "bab4", "bab5"]);
    expect(TOTAL_CHECKLIST).toBe(18);
  });

  it("itemValid batas idx & kind", () => {
    expect(itemValid("bab1", 0)).toBe(true);
    expect(itemValid("bab1", 4)).toBe(true);
    expect(itemValid("bab1", 5)).toBe(false);
    expect(itemValid("bab1", -1)).toBe(false);
    expect(itemValid("bab9", 0)).toBe(false);
    expect(itemValid("toString", 0)).toBe(false);
    expect(itemValid("bab1", 1.5)).toBe(false);
  });

  it("ringkasChecklist menghitung per bab + total", () => {
    const rows = [
      { kind: "bab1", idx: 0, done: true },
      { kind: "bab1", idx: 1, done: true },
      { kind: "bab1", idx: 2, done: false },
      { kind: "bab5", idx: 0, done: true },
      { kind: "bab9", idx: 0, done: true },
    ];
    const r = ringkasChecklist(rows);
    expect(r.total).toBe(18);
    expect(r.selesai).toBe(3);
    expect(r.perBab.find((b) => b.kind === "bab1")).toEqual({ kind: "bab1", selesai: 2, total: 5 });
    expect(r.perBab.find((b) => b.kind === "bab5")).toEqual({ kind: "bab5", selesai: 1, total: 2 });
    expect(r.perBab.find((b) => b.kind === "bab2")).toEqual({ kind: "bab2", selesai: 0, total: 4 });
  });

  it("kosong → 0/18", () => {
    expect(ringkasChecklist([])).toMatchObject({ selesai: 0, total: 18 });
  });
});
