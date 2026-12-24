import { describe, it, expect } from "vitest";
import { ringkasSnapshot, teksRingkas } from "../src/lib/snapshot.js";

describe("ringkasSnapshot", () => {
  it("menghitung panjang tiap koleksi, kosong = 0", () => {
    const r = ringkasSnapshot({ tasks: [{}, {}], notes: [{}], outline: [{}, {}, {}] });
    expect(r).toEqual({
      tasks: 2,
      revisions: 0,
      quotes: 0,
      milestones: 0,
      notes: 1,
      outline: 3,
      admin: 0,
      documents: 0,
    });
    expect(ringkasSnapshot(null)).toMatchObject({ tasks: 0 });
  });
});

describe("teksRingkas", () => {
  it("susun label hanya untuk yang > 0", () => {
    expect(teksRingkas({ tasks: 5, revisions: 3, quotes: 2 })).toBe("5 tugas · 3 revisi · 2 kutipan");
    expect(teksRingkas({ tasks: 0, notes: 1 })).toBe("1 catatan");
    expect(teksRingkas({})).toBe("kosong");
  });
});
