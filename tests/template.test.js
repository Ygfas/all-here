import { describe, it, expect } from "vitest";
import { templateSkripsi, templateProyek, idTemplate, TEMPLATES } from "../src/lib/template.js";
import { TOTAL_OUTLINE } from "../src/lib/alur.js";

const HARI = 86400000;

describe("templateSkripsi", () => {
  const now = 1700000000000;
  const t = templateSkripsi(now);

  it("isi: 5 tugas, 4 milestone (14/30/60/120 hari), 16 outline, 6 admin, 3 catatan", () => {
    expect(t.tasks).toHaveLength(5);
    expect(t.milestones.map((m) => m.due_at - now)).toEqual([14, 30, 60, 120].map((d) => d * HARI));
    expect(t.outline).toHaveLength(TOTAL_OUTLINE);
    expect(t.outline.every((o) => o.chapter && o.title && o.done === false)).toBe(true);
    expect(t.admin).toHaveLength(6);
    expect(t.admin.every((a) => a.title && a.url === null && a.done === false)).toBe(true);
    expect(t.notes).toHaveLength(3);
  });

  it("catatan starter unik dan saling menaut", () => {
    const judul = t.notes.map((n) => n.title);
    expect(new Set(judul).size).toBe(3);
    expect(t.notes.some((n) => n.body.includes("[[Rumusan Masalah]]"))).toBe(true);
    expect(t.notes.some((n) => n.body.includes("[[Metode Penelitian]]"))).toBe(true);
  });
});

describe("templateProyek & idTemplate", () => {
  it("idTemplate: alias skripsi, valid, kosong, asing", () => {
    expect(idTemplate("skripsi")).toBe("kuantitatif");
    expect(idTemplate("kualitatif")).toBe("kualitatif");
    expect(idTemplate("makalah")).toBe("makalah");
    expect(idTemplate("")).toBeNull();
    expect(idTemplate(undefined)).toBeNull();
    expect(idTemplate("entah")).toBeUndefined();
    expect(TEMPLATES).toEqual(["kuantitatif", "kualitatif", "makalah"]);
  });

  it("kualitatif: bab 3 kualitatif (4 subbab) + catatan pedoman wawancara", () => {
    const t = templateProyek("kualitatif", 1700000000000);
    const bab3 = t.outline.filter((o) => o.chapter === "bab3").map((o) => o.title);
    expect(bab3).toHaveLength(4);
    expect(bab3.join(" | ")).toMatch(/triangulasi/i);
    expect(t.admin).toHaveLength(6);
    expect(t.notes.map((n) => n.title)).toContain("Pedoman Wawancara");
    expect(t.notes.some((n) => n.body.includes("[[Catatan Lapangan]]"))).toBe(true);
    expect(t.milestones.map((m) => m.due_at - 1700000000000)).toEqual([14, 30, 60, 120].map((d) => d * HARI));
  });

  it("makalah: hanya bab1–bab3, tanpa syarat sidang, ada Daftar Pustaka", () => {
    const t = templateProyek("makalah", 1700000000000);
    expect(new Set(t.outline.map((o) => o.chapter))).toEqual(new Set(["bab1", "bab2", "bab3"]));
    expect(t.outline).toHaveLength(6);
    expect(t.admin).toHaveLength(0);
    expect(t.notes.map((n) => n.title)).toContain("Daftar Pustaka");
    expect(t.milestones).toHaveLength(2);
  });

  it("id tak dikenal → null; alias skripsi = kuantitatif", () => {
    expect(templateProyek("entah")).toBeNull();
    expect(templateProyek("skripsi", 1700000000000)).toEqual(templateSkripsi(1700000000000));
  });
});
