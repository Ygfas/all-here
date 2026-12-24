/** Butir standar struktur skripsi per bab (indeks = urutan di array). */
export const CHECKLIST = {
  bab1: ["Latar belakang masalah", "Rumusan masalah", "Tujuan penelitian", "Manfaat penelitian", "Batasan penelitian"],
  bab2: ["Tinjauan pustaka", "Kerangka teori", "Penelitian terdahulu", "Hipotesis (jika ada)"],
  bab3: ["Desain penelitian", "Populasi dan sampel", "Instrumen penelitian", "Teknik analisis data"],
  bab4: ["Hasil penelitian", "Pembahasan", "Keterbatasan penelitian"],
  bab5: ["Kesimpulan", "Saran"],
};

export const TOTAL_CHECKLIST = Object.values(CHECKLIST).reduce((n, items) => n + items.length, 0);

export function itemValid(kind, idx) {
  return (
    typeof kind === "string" &&
    Object.hasOwn(CHECKLIST, kind) &&
    Number.isInteger(idx) &&
    idx >= 0 &&
    idx < CHECKLIST[kind].length
  );
}

/** rows: [{kind, idx, done}] → ringkasan per bab + total. */
export function ringkasChecklist(rows = []) {
  const selesaiSet = new Set(rows.filter((r) => r.done).map((r) => `${r.kind}:${r.idx}`));
  const perBab = Object.entries(CHECKLIST).map(([kind, items]) => ({
    kind,
    selesai: items.filter((_, i) => selesaiSet.has(`${kind}:${i}`)).length,
    total: items.length,
  }));
  return {
    perBab,
    selesai: perBab.reduce((n, b) => n + b.selesai, 0),
    total: perBab.reduce((n, b) => n + b.total, 0),
  };
}
