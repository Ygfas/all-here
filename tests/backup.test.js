import { describe, it, expect } from "vitest";
import { buatBackup, rapikanBackup } from "../src/lib/backup.js";

const project = {
  id: "abc123def456",
  title: "Skripsi Uji",
  documents: [
    {
      id: "aaaa1111aaaa",
      title: "Bab 1.docx",
      kind: "bab1",
      status: "revisi",
      url: "https://drive.google.com/x",
      pages: 0,
      createdAt: 10,
      chunks: 0,
    },
    { id: "aaaa2222aaaa", title: "Metode Penelitian", kind: "bab3", status: "draf", url: null, pages: 3, createdAt: 20, chunks: 3 },
  ],
  tasks: [{ id: "bbbb1111bbbb", title: "Kumpul", due_at: 123, done: false }],
  revisions: [{ id: "cccc1111cccc", chapter: "bab1", note: "Perbaiki", done: true, createdAt: 11, doneAt: 12 }],
  quotes: [
    { id: "dddd1111dddd", text: "Kutipan", author: "Sugiyono", year: 2020, title: "Metode", source: null, page: "12", url: null },
  ],
  milestones: [{ id: "eeee1111eeee", title: "Sidang", due_at: 456, done: false }],
  checklist: [{ kind: "bab1", idx: 0, done: true }],
  notes: [{ id: "ffff1111ffff", title: "Ide", body: "Lihat [[Metode]]", createdAt: 30, updatedAt: 31 }],
  outline: [{ id: "abab1111abab", chapter: "bab1", title: "Latar belakang masalah", done: true }],
  admin: [{ id: "acac1111acac", title: "Bukti bebas plagiasi", url: null, done: false }],
  korpus: [
    { id: "adad1111adad", url: "https://youtu.be/dQw4w9WgXcQ", source: "youtube", author: "Rick", title: "Vid", body: "teks", createdAt: 40 },
  ],
};

describe("buatBackup + rapikanBackup", () => {
  it("backup memuat semua bagian, hanya dokumen katalog (PDF tidak ikut)", () => {
    const b = buatBackup(project, "k".repeat(32), 999);
    expect(b).toMatchObject({ versi: 1, dibuat: 999, projectId: "abc123def456", title: "Skripsi Uji", editKey: "k".repeat(32) });
    expect(b.documents).toEqual([
      {
        id: "aaaa1111aaaa",
        title: "Bab 1.docx",
        kind: "bab1",
        status: "revisi",
        url: "https://drive.google.com/x",
        createdAt: 10,
      },
    ]);
    expect(b.tasks).toHaveLength(1);
    expect(b.revisions[0]).toMatchObject({ chapter: "bab1", done: true, doneAt: 12 });
    expect(b.quotes).toHaveLength(1);
    expect(b.milestones).toHaveLength(1);
    expect(b.checklist).toHaveLength(1);
    expect(b.notes).toEqual([
      { id: "ffff1111ffff", title: "Ide", body: "Lihat [[Metode]]", createdAt: 30, updatedAt: 31 },
    ]);
    expect(b.outline).toEqual([{ id: "abab1111abab", chapter: "bab1", title: "Latar belakang masalah", done: true }]);
    expect(b.admin).toEqual([{ id: "acac1111acac", title: "Bukti bebas plagiasi", url: null, done: false }]);
    expect(b.korpus).toHaveLength(1);
  });

  it("bolak-balik: rapikanBackup(buatBackup) mengembalikan data inti", () => {
    const b = buatBackup(project, "k".repeat(32), 999);
    const { error, data } = rapikanBackup(b);
    expect(error).toBeUndefined();
    expect(data.title).toBe("Skripsi Uji");
    expect(data.documents).toHaveLength(1);
    expect(data.tasks).toEqual([{ id: "bbbb1111bbbb", title: "Kumpul", due_at: 123, done: false }]);
    expect(data.revisions).toEqual([
      { id: "cccc1111cccc", chapter: "bab1", note: "Perbaiki", done: true, createdAt: 11, doneAt: 12 },
    ]);
    expect(data.quotes[0]).toMatchObject({ author: "Sugiyono", year: 2020, title: "Metode", page: "12", url: null });
    expect(data.milestones).toEqual([{ id: "eeee1111eeee", title: "Sidang", due_at: 456, done: false }]);
    expect(data.checklist).toEqual([{ kind: "bab1", idx: 0, done: true }]);
    expect(data.notes).toEqual([
      { id: "ffff1111ffff", title: "Ide", body: "Lihat [[Metode]]", createdAt: 30, updatedAt: 31 },
    ]);
    expect(data.outline).toEqual([{ id: "abab1111abab", chapter: "bab1", title: "Latar belakang masalah", done: true }]);
    expect(data.admin).toEqual([{ id: "acac1111acac", title: "Bukti bebas plagiasi", url: null, done: false }]);
    expect(data.korpus).toEqual([
      { id: "adad1111adad", url: "https://youtu.be/dQw4w9WgXcQ", source: "youtube", author: "Rick", title: "Vid", body: "teks", createdAt: 40 },
    ]);
  });

  it("tolak bentuk salah / judul kosong / array bukan list / kebesaran", () => {
    expect(rapikanBackup(null).error).toBeTruthy();
    expect(rapikanBackup({ title: " " }).error).toBeTruthy();
    expect(rapikanBackup({ title: "X", tasks: "bukan-array" }).error).toBeTruthy();
    expect(rapikanBackup({ title: "X", tasks: Array.from({ length: 501 }, () => ({ title: "x" })) }).error).toBeTruthy();
    expect(rapikanBackup({ title: "X" }).data).toMatchObject({
      tasks: [],
      revisions: [],
      quotes: [],
      milestones: [],
      checklist: [],
      notes: [],
      outline: [],
      admin: [],
      documents: [],
    });
  });

  it("sanitasi item: id asing → null, url berbahaya → null, checklist invalid/duplikat dibuang, item tanpa judul dibuang", () => {
    const raw = {
      title: "X",
      tasks: [
        { id: "bukan-hex!", title: "A" },
        { title: " " },
        { id: "abcdef123456", title: "B", due_at: "123", done: true },
      ],
      revisions: [
        { chapter: "bab9", note: "N", done: false },
        { chapter: "bab2", note: "" },
      ],
      quotes: [
        { author: "A", year: "2020", title: "T", url: "javascript:alert(1)" },
        { author: "B", year: "20", title: "T" },
      ],
      milestones: [{ title: "M" }, { title: "" }],
      checklist: [
        { kind: "bab1", idx: 0, done: true },
        { kind: "bab1", idx: 0, done: false },
        { kind: "bab1", idx: 99, done: true },
        { kind: "bab9", idx: 0, done: true },
      ],
      documents: [
        { title: "D", kind: "bab9", status: "ngawur", url: "https://x.id" },
        { title: "" },
      ],
      notes: [
        { title: "N", body: "isi" },
        { title: "" },
        { title: "X", body: "x".repeat(20001) },
      ],
      korpus: [
        { url: "https://x.com/jack/status/20", source: "x", author: "jack", body: "hai" },
        { url: "javascript:alert(1)", source: "manual" },
        { url: "https://youtu.be/dQw4w9WgXcQ", body: "x".repeat(20001) },
      ],
    };
    const { data } = rapikanBackup(raw);
    expect(data.tasks).toEqual([
      { id: null, title: "A", due_at: null, done: false },
      { id: "abcdef123456", title: "B", due_at: 123, done: true },
    ]);
    expect(data.revisions).toEqual([
      { id: null, chapter: "umum", note: "N", done: false, createdAt: expect.any(Number), doneAt: null },
    ]);
    expect(data.quotes).toHaveLength(1);
    expect(data.quotes[0]).toMatchObject({ author: "A", year: 2020, title: "T", url: null });
    expect(data.milestones).toEqual([{ id: null, title: "M", due_at: null, done: false }]);
    expect(data.checklist).toEqual([{ kind: "bab1", idx: 0, done: true }]);
    expect(data.documents[0]).toMatchObject({ title: "D", kind: "lainnya", status: "draf", url: "https://x.id" });
    expect(data.notes).toEqual([
      { id: null, title: "N", body: "isi", createdAt: expect.any(Number), updatedAt: expect.any(Number) },
    ]);
    expect(data.korpus).toHaveLength(1);
    expect(data.korpus[0]).toMatchObject({ url: "https://x.com/jack/status/20", source: "x", author: "jack", body: "hai" });
  });
});
