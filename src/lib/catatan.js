const RE_TAUTAN = /\[\[([^\[\]]{1,80})\]\]/g;

export const kunciJudul = (s) => String(s ?? "").trim().toLowerCase();

/** Ambil judul unik di dalam [[...]] (trim, dedupe case-insensitive, urut muncul). */
export function parseTautan(body = "") {
  const out = [];
  const lihat = new Set();
  for (const m of String(body ?? "").matchAll(RE_TAUTAN)) {
    const judul = m[1].trim();
    const k = judul.toLowerCase();
    if (!judul || lihat.has(k)) continue;
    lihat.add(k);
    out.push(judul);
  }
  return out;
}

/**
 * notes: [{id, title, body}]
 * → simpul [{id, judul, tautanKeluar [id], tautanMasuk [id]}], sisi [{dari, ke}], belumAda [{judul, dari [id]}]
 * Tautan mencocokkan judul catatan (case-insensitive); judul ganda dipakai yang pertama; tautan diri diabaikan.
 */
export function petaCatatan(notes = []) {
  const byKey = new Map();
  for (const n of notes) {
    const k = kunciJudul(n.title);
    if (k && !byKey.has(k)) byKey.set(k, n);
  }

  const simpulMap = new Map();
  for (const n of notes) simpulMap.set(n.id, { id: n.id, judul: n.title, tautanKeluar: [], tautanMasuk: [] });
  const sisi = [];
  const belumMap = new Map();

  for (const n of notes) {
    const asal = simpulMap.get(n.id);
    for (const judul of parseTautan(n.body)) {
      const target = byKey.get(kunciJudul(judul));
      if (!target) {
        const k = kunciJudul(judul);
        const cur = belumMap.get(k) ?? { judul, dari: [] };
        if (!cur.dari.includes(n.id)) cur.dari.push(n.id);
        belumMap.set(k, cur);
        continue;
      }
      if (target.id === n.id) continue;
      if (!asal.tautanKeluar.includes(target.id)) {
        asal.tautanKeluar.push(target.id);
        sisi.push({ dari: n.id, ke: target.id });
      }
      const tujuan = simpulMap.get(target.id);
      if (!tujuan.tautanMasuk.includes(n.id)) tujuan.tautanMasuk.push(n.id);
    }
  }

  return { simpul: [...simpulMap.values()], sisi, belumAda: [...belumMap.values()] };
}
