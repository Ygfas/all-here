import { describe, it, expect } from "vitest";
import { GLOSARIUM, LANGKAH_PANDUAN, labelUji, progresLangkah, rekomendasiUji, TUJUAN_UJI } from "../src/lib/panduan.js";

describe("rekomendasiUji", () => {
  it("tujuan kosong → id null dengan pesan", () => {
    const r = rekomendasiUji({});
    expect(r.id).toBeNull();
    expect(r.label).toBeNull();
    expect(r.alasan).toMatch(/Pilih tujuan/);
  });

  it("deskriptif, asumsi, kategori, reliabilitas, pengaruh", () => {
    expect(rekomendasiUji({ tujuan: "deskriptif" }).id).toBe("deskriptif");
    const asumsi = rekomendasiUji({ tujuan: "asumsi" });
    expect(asumsi.id).toBe("shapiro");
    expect(asumsi.cekAsumsi).toEqual(["levene"]);
    expect(rekomendasiUji({ tujuan: "kategori" }).id).toBe("chi-square");
    expect(rekomendasiUji({ tujuan: "reliabilitas" }).id).toBe("reliabilitas");
    const pengaruh = rekomendasiUji({ tujuan: "pengaruh" });
    expect(pengaruh.id).toBe("regresi");
    expect(pengaruh.cekAsumsi).toContain("shapiro");
  });

  it("banding2 independen mengikuti normalitas & homogenitas", () => {
    expect(rekomendasiUji({ tujuan: "banding2", normal: "tidak" }).id).toBe("mann-whitney");
    const welch = rekomendasiUji({ tujuan: "banding2", normal: "ya", homogen: "tidak" });
    expect(welch.id).toBe("welch");
    const belumNormalTidakHomogen = rekomendasiUji({ tujuan: "banding2", normal: "belum", homogen: "tidak" });
    expect(belumNormalTidakHomogen.id).toBe("welch");
    expect(belumNormalTidakHomogen.cekAsumsi).toEqual(["shapiro"]);
    expect(belumNormalTidakHomogen.alternatif).toBe("mann-whitney");
    const cekHomogen = rekomendasiUji({ tujuan: "banding2", normal: "ya", homogen: "belum" });
    expect(cekHomogen.id).toBe("levene");
    expect(cekHomogen.alternatif).toBe("welch");
    expect(rekomendasiUji({ tujuan: "banding2", normal: "ya", homogen: "ya" }).id).toBe("uji-t");
    const belum = rekomendasiUji({ tujuan: "banding2", normal: "belum", homogen: "belum" });
    expect(belum.id).toBe("uji-t");
    expect(belum.cekAsumsi).toEqual(["shapiro", "levene"]);
    expect(belum.alternatif).toBe("mann-whitney");
  });

  it("banding2 berpasangan", () => {
    expect(rekomendasiUji({ tujuan: "banding2", pasangan: true, normal: "tidak" }).id).toBe("wilcoxon");
    const belum = rekomendasiUji({ tujuan: "banding2", pasangan: true, normal: "belum" });
    expect(belum.id).toBe("paired-t");
    expect(belum.alternatif).toBe("wilcoxon");
    expect(rekomendasiUji({ tujuan: "banding2", pasangan: true, normal: "ya" }).id).toBe("paired-t");
  });

  it("banding3 → ANOVA + post hoc, cek asumsi lengkap", () => {
    const r = rekomendasiUji({ tujuan: "banding3" });
    expect(r.id).toBe("anova-posthoc");
    expect(r.cekAsumsi).toEqual(["shapiro", "levene"]);
    expect(rekomendasiUji({ tujuan: "banding3", normal: "tidak" }).id).toBe("anova-posthoc");
  });

  it("hubungan: Pearson vs Spearman", () => {
    expect(rekomendasiUji({ tujuan: "hubungan", normal: "tidak" }).id).toBe("spearman");
    const p = rekomendasiUji({ tujuan: "hubungan", normal: "belum" });
    expect(p.id).toBe("pearson");
    expect(p.alternatif).toBe("spearman");
  });

  it("semua id rekomendasi punya label; semua tujuan punya label", () => {
    expect(TUJUAN_UJI.length).toBeGreaterThanOrEqual(8);
    for (const t of TUJUAN_UJI) {
      const r = rekomendasiUji({ tujuan: t.id });
      expect(r.label).toBeTruthy();
      expect(r.label).not.toBe(r.id === "deskriptif" ? "deskriptif" : "");
    }
    for (const id of ["deskriptif", "penguin"]) expect(labelUji(id)).toBeTruthy();
  });

  it("labelUji jatuh ke id bila tak dikenal; kosong → string kosong", () => {
    expect(labelUji("uji-t")).toBe("Uji t independen");
    expect(labelUji("entah")).toBe("entah");
    expect(labelUji(null)).toBe("");
  });
});

describe("progresLangkah", () => {
  it("proyek kosong → belum ada yang selesai, langkah aktif pertama", () => {
    const r = progresLangkah({});
    expect(r.langkah.map((l) => l.selesai)).toEqual([false, false, false, false, false, false]);
    expect(r.aktif).toBe(0);
    expect(r.langkah[0].aktif).toBe(true);
    expect(r.semuaSelesai).toBe(false);
  });

  it("proyek berjudul saja → langkah 1 selesai, aktif di langkah 2", () => {
    const r = progresLangkah({ title: "Skripsi" });
    expect(r.langkah[0].selesai).toBe(true);
    expect(r.aktif).toBe(1);
  });

  it("bahan, naskah, dataset, dan milestone menandai langkahnya", () => {
    const r = progresLangkah(
      {
        title: "Skripsi",
        documents: [{ id: "d" }],
        naskah: [{ chapter: "bab1", body: "isi" }],
        revisions: [{ done: true }],
        milestones: [{ done: true }],
      },
      { adaDataset: true },
    );
    expect(r.langkah.map((l) => l.selesai)).toEqual([true, true, true, true, true, true]);
    expect(r.aktif).toBeNull();
    expect(r.semuaSelesai).toBe(true);
  });

  it("dataset browser saja cukup untuk langkah data; kode juga", () => {
    expect(progresLangkah({}, { adaDataset: true }).langkah[3].selesai).toBe(true);
    expect(progresLangkah({ codes: [{ code: "A" }] }).langkah[3].selesai).toBe(true);
  });

  it("revisi selesai + 1 bab terisi menandai langkah tulis selesai", () => {
    const r = progresLangkah({
      naskah: [{ chapter: "bab1", body: "isi" }],
      revisions: [{ done: true }],
    });
    expect(r.langkah[4].selesai).toBe(true);
    const belum = progresLangkah({
      naskah: [{ chapter: "bab1", body: "isi" }],
      revisions: [{ done: false }],
    });
    expect(belum.langkah[4].selesai).toBe(false);
  });
});

describe("konten panduan", () => {
  it("6 langkah dengan tab dan tips", () => {
    expect(LANGKAH_PANDUAN).toHaveLength(6);
    for (const l of LANGKAH_PANDUAN) {
      expect(l.judul.length).toBeGreaterThan(3);
      expect(l.isi.length).toBeGreaterThan(20);
      expect(Array.isArray(l.tabs) && l.tabs.length > 0).toBe(true);
    }
  });

  it("glosarium unik dan tidak kosong", () => {
    expect(GLOSARIUM.length).toBeGreaterThanOrEqual(12);
    const istilah = GLOSARIUM.map((g) => g.istilah);
    expect(new Set(istilah).size).toBe(istilah.length);
    expect(GLOSARIUM.every((g) => g.arti.length > 20)).toBe(true);
  });
});
