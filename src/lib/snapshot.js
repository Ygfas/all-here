/** Jumlah item per jenis dari data cadangan/snapshot. */
export function ringkasSnapshot(raw) {
  const data = raw && typeof raw === "object" ? raw : {};
  const n = (k) => (Array.isArray(data[k]) ? data[k].length : 0);
  return {
    tasks: n("tasks"),
    revisions: n("revisions"),
    quotes: n("quotes"),
    milestones: n("milestones"),
    notes: n("notes"),
    outline: n("outline"),
    admin: n("admin"),
    documents: n("documents"),
  };
}

/** Teks ringkas untuk daftar versi, mis. "5 tugas · 3 revisi · 2 kutipan". */
export function teksRingkas(r = {}) {
  const bagian = [
    [r.tasks, "tugas"],
    [r.revisions, "revisi"],
    [r.quotes, "kutipan"],
    [r.milestones, "milestone"],
    [r.notes, "catatan"],
    [r.outline, "subbab"],
    [r.admin, "syarat"],
    [r.documents, "berkas"],
  ];
  const isi = bagian.filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}`);
  return isi.length ? isi.join(" · ") : "kosong";
}
