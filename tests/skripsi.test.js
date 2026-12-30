import { describe, it, expect } from "vitest";
import { babKosong, langkahBerikutnya, langkahBerikutnyaDetail, ringkasanBimbingan, cekUrl } from "../src/lib/skripsi.js";
import { wib } from "../src/lib/deadline.js";

const doc = (kind, extra = {}) => ({ kind, chunks: 5, ...extra });

describe("babKosong", () => {
  it("semua bab kosong", () => {
    expect(babKosong([])).toEqual(["Bab 1", "Bab 2", "Bab 3", "Bab 4", "Bab 5"]);
  });

  it("bab yang sudah ada dilewati", () => {
    expect(babKosong([doc("bab1"), doc("bab3")])).toEqual(["Bab 2", "Bab 4", "Bab 5"]);
  });

  it("lengkap + kind lain diabaikan", () => {
    const docs = ["bab1", "bab2", "bab3", "bab4", "bab5", "lainnya", "proposal"].map((k) => doc(k));
    expect(babKosong(docs)).toEqual([]);
  });

  it("duplikat tidak dihitung dua kali", () => {
    expect(babKosong([doc("bab2"), doc("bab2"), doc("lainnya")])).toEqual(["Bab 1", "Bab 3", "Bab 4", "Bab 5"]);
  });
});

describe("langkahBerikutnya", () => {
  it("proyek kosong → unggah PDF", () => {
    expect(langkahBerikutnya({})).toBe("Unggah PDF bahan pertama (proposal atau Bab 1) supaya bisa ditanya.");
  });

  it("detail: tab tujuan cocok untuk tiap kondisi", () => {
    expect(langkahBerikutnyaDetail({}).tab).toBe("berkas");
    expect(
      langkahBerikutnyaDetail({ revisions: [{ chapter: "bab1", note: "x", done: false }] }).tab,
    ).toBe("bimbingan");
    expect(
      langkahBerikutnyaDetail({ tasks: [{ title: "Y", due_at: 10, done: false }], documents: [doc("bab1")] }).tab,
    ).toBe("tenggat");
    expect(langkahBerikutnyaDetail({ documents: [doc("bab1")] }).tab).toBe("berkas");
    expect(langkahBerikutnyaDetail({ documents: ["bab1", "bab2", "bab3", "bab4", "bab5"].map(doc) }).tab).toBe(
      "data",
    );
  });

  it("revisi terbuka menang", () => {
    const revisions = [{ chapter: "bab1", note: "Perbaiki rumusan masalah", done: false }];
    expect(langkahBerikutnya({ revisions, documents: [doc("bab1")] })).toBe(
      'Selesaikan revisi "Perbaiki rumusan masalah" (Bab 1).',
    );
  });

  it("revisi menang atas tenggat", () => {
    const revisions = [{ chapter: "bab2", note: "Tambah jurnal", done: false }];
    const tasks = [{ title: "Kumpul", due_at: 100, done: false }];
    expect(langkahBerikutnya({ revisions, tasks, documents: [doc("bab2")] })).toBe(
      'Selesaikan revisi "Tambah jurnal" (Bab 2).',
    );
  });

  it("revisi selesai dilewati → tenggat paling awal", () => {
    const revisions = [{ chapter: "bab1", note: "Beres", done: true }];
    const tasks = [
      { title: "X", due_at: 100, done: false },
      { title: "Y", due_at: 50, done: false },
    ];
    expect(langkahBerikutnya({ revisions, tasks, documents: [doc("bab1")] })).toBe('Kejar tenggat "Y".');
  });

  it("tugas selesai / tanpa due_at tidak dihitung", () => {
    const tasks = [
      { title: "Baca", due_at: null, done: false },
      { title: "X", due_at: 5, done: true },
    ];
    expect(langkahBerikutnya({ tasks, documents: [doc("bab1")] })).toBe(
      "Lengkapi berkas: belum ada Bab 2, Bab 3, Bab 4, Bab 5.",
    );
  });

  it("hanya katalog (tanpa PDF) → unggah PDF", () => {
    expect(langkahBerikutnya({ documents: [{ kind: "bab1", chunks: 0 }] })).toBe(
      "Unggah PDF bahan pertama (proposal atau Bab 1) supaya bisa ditanya.",
    );
  });

  it("proposal ber-chunks → lengkapi bab", () => {
    expect(langkahBerikutnya({ documents: [doc("proposal")] })).toBe(
      "Lengkapi berkas: belum ada Bab 1, Bab 2, Bab 3, Bab 4, Bab 5.",
    );
  });

  it("semua beres", () => {
    const documents = ["bab1", "bab2", "bab3", "bab4", "bab5"].map((k) => doc(k));
    expect(langkahBerikutnya({ documents })).toBe("Revisi dan tenggat sudah beres. Tanya bahan atau uji data.");
  });
});

describe("ringkasanBimbingan", () => {
  const NOW = wib(2026, 12, 24, 10, 0); // Kamis, 24 Des 2026 10:00 WIB

  it("kelompok bab + selesai di bawah", () => {
    const revisions = [
      { chapter: "umum", note: "Kirim draf ke dosen", done: false },
      { chapter: "bab1", note: "Perbaiki rumusan masalah", done: true },
      { chapter: "bab2", note: "Tambah 5 jurnal terbaru", done: false },
    ];
    expect(ringkasanBimbingan({ title: "Skripsi: pengaruh jam belajar", revisions, now: NOW })).toBe(
      "Ringkasan bimbingan — Skripsi: pengaruh jam belajar\n24 Des 2026\n\nMasih dikerjakan (2):\n- Bab 2: Tambah 5 jurnal terbaru\n- Umum: Kirim draf ke dosen\n\nSudah selesai (1):\n- Bab 1: Perbaiki rumusan masalah",
    );
  });

  it("kosong", () => {
    expect(ringkasanBimbingan({ title: "X", revisions: [], now: NOW })).toBe("Belum ada catatan bimbingan.");
  });

  it("bagian selesai dilewati kalau kosong", () => {
    const revisions = [{ chapter: "bab3", note: "Metode", done: false }];
    expect(ringkasanBimbingan({ title: "X", revisions, now: NOW })).toBe(
      "Ringkasan bimbingan — X\n24 Des 2026\n\nMasih dikerjakan (1):\n- Bab 3: Metode",
    );
  });
});

describe("cekUrl", () => {
  it("kosong/null → null", () => {
    expect(cekUrl("")).toEqual({ ok: true, url: null });
    expect(cekUrl("   ")).toEqual({ ok: true, url: null });
    expect(cekUrl(null)).toEqual({ ok: true, url: null });
  });

  it("http/https diterima dan di-trim", () => {
    expect(cekUrl(" https://drive.google.com/x ")).toEqual({ ok: true, url: "https://drive.google.com/x" });
    expect(cekUrl("http://contoh.id")).toEqual({ ok: true, url: "http://contoh.id" });
  });

  it("skema lain / tidak valid / terlalu panjang ditolak", () => {
    expect(cekUrl("javascript:alert(1)")).toEqual({ ok: false });
    expect(cekUrl("data:text/html,hi")).toEqual({ ok: false });
    expect(cekUrl("https://")).toEqual({ ok: false });
    expect(cekUrl("https://a.b/" + "x".repeat(500))).toEqual({ ok: false });
    expect(cekUrl(123)).toEqual({ ok: false });
  });
});
