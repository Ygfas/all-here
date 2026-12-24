const teks = (v) => (typeof v === "string" ? v.trim() : "");

/** Tindak lanjut multi-baris → daftar baris revisi (bullets dibuang, maks 20, tiap baris ≤500). */
export function barisTindakLanjut(text) {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((s) => s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((s) => s.slice(0, 500));
}

/** Body pertemuan mentah → {dateAt, agenda, hasil, tindakLanjut} atau {error}. */
export function rapikanPertemuan(raw) {
  const dateAt = Number(raw?.dateAt);
  if (!Number.isFinite(dateAt) || dateAt < 946684800000 || dateAt > 4102444800000) {
    return { error: "Tanggal pertemuan tidak valid." };
  }
  const agenda = teks(raw?.agenda);
  if (agenda.length < 1 || agenda.length > 300) return { error: "Agenda wajib diisi (maksimal 300 karakter)." };
  const hasil = typeof raw?.hasil === "string" ? raw.hasil.trim() : "";
  if (hasil.length > 3000) return { error: "Hasil pertemuan maksimal 3.000 karakter." };
  const tindakLanjut = typeof raw?.tindakLanjut === "string" ? raw.tindakLanjut.trim() : "";
  if (tindakLanjut.length > 1000) return { error: "Tindak lanjut maksimal 1.000 karakter." };
  return { dateAt: Math.trunc(dateAt), agenda, hasil, tindakLanjut: tindakLanjut || null };
}

/** Pertemuan → tugas virtual siap diekspor .ics (pakai toICS). */
export function pertemuanKeIcsItems(items = []) {
  return items.map((p) => ({ id: p.id, title: `Bimbingan: ${p.agenda}`, due_at: p.dateAt }));
}
