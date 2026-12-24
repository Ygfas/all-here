import { describe, it, expect } from "vitest";
import { cariProyek } from "../src/lib/cari.js";

const project = {
  revisions: [{ chapter: "bab2", note: "Tambah 5 jurnal terbaru", done: false }],
  quotes: [
    {
      text: "Uji t membandingkan dua kelompok.",
      author: "Sugiyono",
      year: 2020,
      title: "Metode Penelitian",
      source: "Alfabeta",
    },
    { text: "", author: "Creswell, J. W.", year: 2018, title: "Research Design", source: "SAGE" },
  ],
  tasks: [{ title: "Kumpul jurnal", done: false }],
  milestones: [{ title: "Sidang skripsi", done: false }],
  documents: [{ title: "Draf Bab 1 revisi 3.docx", kind: "bab1" }],
  notes: [{ title: "Rencana Bab 2", body: "lihat [[Metode Penelitian]]" }],
};

describe("cariProyek", () => {
  it("query < 2 karakter → []", () => {
    expect(cariProyek(project, " ")).toEqual([]);
    expect(cariProyek(project, "j")).toEqual([]);
  });

  it("cocok case-insensitive di beberapa bagian + tab tujuan", () => {
    expect(cariProyek(project, "JURNAL")).toEqual([
      { jenis: "Bimbingan", teks: "Tambah 5 jurnal terbaru", ket: "Bab 2", tab: "bimbingan" },
      { jenis: "Tenggat", teks: "Kumpul jurnal", ket: "aktif", tab: "tenggat" },
    ]);
  });

  it("referensi tanpa teks pakai judul; author, milestone, berkas", () => {
    expect(cariProyek(project, "creswell")).toEqual([
      { jenis: "Kutipan", teks: "Research Design", ket: "Creswell, J. W. (2018)", tab: "kutipan" },
    ]);
    expect(cariProyek(project, "sidang")).toEqual([
      { jenis: "Milestone", teks: "Sidang skripsi", ket: "aktif", tab: "timeline" },
    ]);
    expect(cariProyek(project, "docx")[0]).toMatchObject({ jenis: "Berkas", tab: "berkas", ket: "Bab 1" });
  });

  it("catatan cocok judul/isi → tab catatan", () => {
    expect(cariProyek(project, "rencana")).toEqual([
      { jenis: "Catatan", teks: "Rencana Bab 2", ket: "catatan", tab: "catatan" },
    ]);
    expect(cariProyek(project, "lihat")).toEqual([
      { jenis: "Catatan", teks: "Rencana Bab 2", ket: "catatan", tab: "catatan" },
    ]);
  });

  it("limit dipotong", () => {
    const many = { tasks: Array.from({ length: 40 }, (_, i) => ({ title: `tugas ${i}`, done: false })) };
    expect(cariProyek(many, "tugas", { limit: 5 })).toHaveLength(5);
  });
});
