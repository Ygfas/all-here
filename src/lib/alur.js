/** Rencana subbab standar per bab (urutan = urutan tampil). */
export const OUTLINE_BAB = {
  bab1: ["Latar belakang masalah", "Rumusan masalah", "Tujuan penelitian", "Manfaat penelitian", "Batasan masalah"],
  bab2: ["Landasan teori", "Penelitian terdahulu", "Kerangka berpikir"],
  bab3: ["Jenis dan desain penelitian", "Populasi dan sampel", "Teknik pengumpulan data", "Teknik analisis data"],
  bab4: ["Hasil penelitian", "Pembahasan"],
  bab5: ["Kesimpulan", "Saran"],
};

/** Dokumen/berkas wajib menjelang sidang (bisa ditambah/dihapus pengguna). */
export const ADMIN_SIDANG = [
  "Transkrip nilai",
  "Lembar persetujuan pembimbing",
  "Lembar pengesahan",
  "Bukti bebas plagiasi",
  "Naskah skripsi final (PDF)",
  "Slide presentasi sidang",
];

export const TOTAL_OUTLINE = Object.values(OUTLINE_BAB).reduce((n, items) => n + items.length, 0);

export function itemOutlineValid(chapter, title) {
  if (typeof chapter !== "string" || !Object.hasOwn(OUTLINE_BAB, chapter)) return false;
  if (typeof title !== "string") return false;
  const s = title.trim();
  return s.length >= 1 && s.length <= 120;
}

/** items: [{chapter, done}] → progres per bab + total. */
export function progresOutline(items = []) {
  const perBab = Object.entries(OUTLINE_BAB).map(([chapter]) => {
    const rows = items.filter((i) => i.chapter === chapter);
    return { chapter, selesai: rows.filter((r) => r.done).length, total: rows.length };
  });
  return {
    perBab,
    selesai: items.filter((i) => i.done).length,
    total: items.length,
  };
}

export function ringkasAdmin(items = []) {
  return { selesai: items.filter((i) => i.done).length, total: items.length };
}
