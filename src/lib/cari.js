import { CHAPTERS, KINDS } from "./skripsi.js";

/** Pencarian teks sederhana di seluruh isi proyek (case-insensitive, minimal 2 karakter). */
export function cariProyek(project = {}, query = "", { limit = 30 } = {}) {
  const q = String(query ?? "").trim().toLowerCase();
  if (q.length < 2) return [];
  const cocok = (s) => String(s ?? "").toLowerCase().includes(q);
  const out = [];

  for (const r of project.revisions ?? []) {
    if (cocok(r.note)) {
      out.push({ jenis: "Bimbingan", teks: r.note, ket: CHAPTERS[r.chapter] ?? CHAPTERS.umum, tab: "bimbingan" });
    }
  }
  for (const qt of project.quotes ?? []) {
    if (cocok(qt.text) || cocok(qt.title) || cocok(qt.author) || cocok(qt.source)) {
      out.push({ jenis: "Kutipan", teks: qt.text || qt.title, ket: `${qt.author} (${qt.year})`, tab: "kutipan" });
    }
  }
  for (const t of project.tasks ?? []) {
    if (cocok(t.title)) {
      out.push({ jenis: "Tenggat", teks: t.title, ket: t.done ? "selesai" : "aktif", tab: "tenggat" });
    }
  }
  for (const m of project.milestones ?? []) {
    if (cocok(m.title)) {
      out.push({ jenis: "Milestone", teks: m.title, ket: m.done ? "selesai" : "aktif", tab: "timeline" });
    }
  }
  for (const d of project.documents ?? []) {
    if (cocok(d.title)) {
      out.push({ jenis: "Berkas", teks: d.title, ket: KINDS[d.kind] ?? d.kind, tab: "berkas" });
    }
  }
  for (const n of project.notes ?? []) {
    if (cocok(n.title) || cocok(n.body)) {
      out.push({ jenis: "Catatan", teks: n.title, ket: "catatan", tab: "catatan" });
    }
  }
  return out.slice(0, limit);
}
