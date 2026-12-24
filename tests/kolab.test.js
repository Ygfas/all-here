import { describe, it, expect } from "vitest";
import {
  komentarValid,
  labelPeran,
  labelTarget,
  linkAkses,
  masaValid,
  ringkasKomentar,
  roleValid,
  shareAktif,
  targetValid,
} from "../src/lib/kolab.js";

describe("target & peran", () => {
  it("targetValid hanya target dikenal", () => {
    expect(targetValid("umum")).toBe(true);
    expect(targetValid("catatan")).toBe(true);
    expect(targetValid("bab1")).toBe(false);
    expect(targetValid(null)).toBe(false);
  });

  it("labelTarget fallback ke Umum", () => {
    expect(labelTarget("berkas")).toBe("Berkas");
    expect(labelTarget("ngawur")).toBe("Umum");
  });

  it("labelPeran & roleValid", () => {
    expect(labelPeran("pemilik")).toBe("Pemilik");
    expect(labelPeran("dosen")).toBe("Pembimbing");
    expect(labelPeran("editor")).toBe("Kolaborator");
    expect(labelPeran("x")).toBe("Pengunjung");
    expect(roleValid("dosen")).toBe(true);
    expect(roleValid("editor")).toBe(true);
    expect(roleValid("pemilik")).toBe(false);
  });
});

describe("komentarValid", () => {
  it("trim 1..2000", () => {
    expect(komentarValid("  halo  ")).toBe("halo");
    expect(komentarValid("   ")).toBe("");
    expect(komentarValid("x".repeat(2000))).toHaveLength(2000);
    expect(komentarValid("x".repeat(2001))).toBe("");
    expect(komentarValid(null)).toBe("");
  });
});

describe("ringkasKomentar", () => {
  it("hitung terbuka vs total", () => {
    expect(ringkasKomentar([{ resolved: false }, { resolved: true }, { resolved: false }])).toEqual({ terbuka: 2, total: 3 });
    expect(ringkasKomentar()).toEqual({ terbuka: 0, total: 0 });
  });
});

describe("linkAkses", () => {
  it("format origin/p/id#s=token", () => {
    expect(linkAkses("http://localhost:3100", "abc123", "deadbeef")).toBe("http://localhost:3100/p/abc123#s=deadbeef");
  });
});

describe("masaValid & shareAktif", () => {
  it("masa berlaku hanya 0/7/30/90 hari (0/kosong = permanen)", () => {
    expect(masaValid(undefined)).toEqual({ ok: true, hari: 0 });
    expect(masaValid(0)).toEqual({ ok: true, hari: 0 });
    expect(masaValid(30)).toEqual({ ok: true, hari: 30 });
    expect(masaValid(10).ok).toBe(false);
    expect(masaValid("abc").ok).toBe(false);
  });

  it("share aktif bila tidak dicabut dan belum kedaluwarsa", () => {
    const now = 1000;
    expect(shareAktif({ revoked: false, expiresAt: null }, now)).toBe(true);
    expect(shareAktif({ revoked: true, expiresAt: null }, now)).toBe(false);
    expect(shareAktif({ revoked: false, expiresAt: 2000 }, now)).toBe(true);
    expect(shareAktif({ revoked: false, expiresAt: 500 }, now)).toBe(false);
    expect(shareAktif({ revoked: false, expiresAt: 1000 }, now)).toBe(false);
    expect(shareAktif(null, now)).toBe(false);
  });
});
