const RE_KURUNG = /\(([^()]{2,240})\)/g;
const RE_ITEM =
  /^([A-Z][\p{L}.'\-]*(?:\s+(?:&|dan|and)\s+[A-Z][\p{L}.'\-]*)?(?:\s+et\s+al\.?)?)\s*,\s*(\d{4})(?:\s*,\s*(?:hlm|hal|h)\.?\s*[\d–\-]+)?$/u;
const RE_NARASI =
  /([A-Z][\p{L}.'\-]*(?:\s+(?:&|dan|and)\s+[A-Z][\p{L}.'\-]*)?(?:\s+et\s+al\.?)?)\s*\((\d{4})\)/gu;

/** "Creswell, J. W." / "Creswell & Creswell" / "Ramadhan et al." → nama pertama huruf kecil. */
export function namaPertama(author) {
  return String(author ?? "")
    .split(/\s*(?:&|\bdan\b|\band\b|,|\bet\s+al\.?)\s*/i)[0]
    .trim()
    .toLowerCase();
}

/** Sitasi dalam teks PDF: (Penulis, Tahun), (Penulis & Penulis, Tahun, hlm. X), Penulis (Tahun). */
export function ekstrakSitasi(chunks = []) {
  const hasil = [];
  for (const c of chunks) {
    const text = String(c?.text ?? "");
    for (const m of text.matchAll(RE_KURUNG)) {
      for (const bagian of m[1].split(";")) {
        const item = bagian.trim().match(RE_ITEM);
        if (item) hasil.push({ author: item[1].trim(), year: Number(item[2]), title: c.title, page: c.page });
      }
    }
    for (const m of text.matchAll(RE_NARASI)) {
      hasil.push({ author: m[1].trim(), year: Number(m[2]), title: c.title, page: c.page });
    }
  }
  return hasil;
}

const urutNama = (a, b) => {
  const ka = `${a.author} ${a.year}`.toLowerCase();
  const kb = `${b.author} ${b.year}`.toLowerCase();
  return ka < kb ? -1 : ka > kb ? 1 : 0;
};

/**
 * Bandingkan sitasi di teks PDF dengan daftar kutipan/pustaka proyek.
 * Hanya mencocokkan nama keluarga pertama + tahun (heuristik, bukan parser sitasi penuh).
 */
export function cekKonsistensi(chunks = [], quotes = []) {
  const sitasi = ekstrakSitasi(chunks);

  const diTeks = new Map();
  for (const s of sitasi) {
    const k = `${namaPertama(s.author)}|${s.year}`;
    const cur = diTeks.get(k) ?? { author: s.author, year: s.year, jumlah: 0, sumber: [] };
    cur.jumlah += 1;
    if (!cur.sumber.some((x) => x.title === s.title && x.page === s.page)) {
      cur.sumber.push({ title: s.title, page: s.page });
    }
    diTeks.set(k, cur);
  }

  const diDaftar = new Map();
  for (const q of quotes) {
    const k = `${namaPertama(q.author)}|${Number(q.year)}`;
    if (!diDaftar.has(k)) diDaftar.set(k, { author: q.author, year: Number(q.year), title: q.title });
  }

  const tanpaEntri = [...diTeks.entries()]
    .filter(([k]) => !diDaftar.has(k))
    .map(([, v]) => v)
    .sort(urutNama);
  const takDikutip = [...diDaftar.entries()]
    .filter(([k]) => !diTeks.has(k))
    .map(([, v]) => v)
    .sort(urutNama);

  return { jumlahSitasi: sitasi.length, tanpaEntri, takDikutip };
}
