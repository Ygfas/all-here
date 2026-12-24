const kosong = (v) => v === "" || v == null;
const angkaValid = (v) => {
  const s = String(v).trim();
  if (!/^-?\d+([.,]\d+)?$/.test(s)) return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

const median = (nums) => {
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const modus = (arr) => {
  const hit = new Map();
  for (const v of arr) hit.set(v, (hit.get(v) ?? 0) + 1);
  let best;
  let n = 0;
  for (const [v, c] of hit) {
    if (c > n) {
      best = v;
      n = c;
    }
  }
  return best;
};

/**
 * Bersihkan dataset CSV tanpa memutasi input.
 * Urutan: trim → desimalKoma → paksaAngka → buangKosong → buangDuplikat → isiKosong.
 */
export function rapikanData(dataset, opsi = {}) {
  const {
    trim = false,
    desimalKoma = false,
    paksaAngka = false,
    kolomAngka = [],
    buangKosong = false,
    buangDuplikat = false,
    isiKosong = "tidak",
  } = opsi;

  const columns = (dataset?.columns ?? []).map((c) => ({ ...c }));
  let rows = (dataset?.rows ?? []).map((r) => ({ ...r }));
  const laporan = { totalAwal: rows.length, sisaBaris: 0, duplikat: 0, kosong: 0, nonAngka: {}, diisi: {}, kolomAngkaBaru: [] };
  const namaKolom = columns.map((c) => c.name);

  if (trim) {
    for (const row of rows) {
      for (const col of columns) {
        if (col.type !== "string") continue;
        const v = row[col.name];
        row[col.name] = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : v;
      }
    }
  }

  if (desimalKoma) {
    for (const col of columns) {
      if (col.type !== "string") continue;
      const vals = rows.map((r) => r[col.name]).filter((v) => !kosong(v));
      if (!vals.length) continue;
      const adaKoma = vals.some((v) => /^-?\d+,\d+$/.test(String(v).trim()));
      if (!adaKoma || !vals.every((v) => /^-?\d+([.,]\d+)?$/.test(String(v).trim()))) continue;
      for (const row of rows) {
        if (!kosong(row[col.name])) row[col.name] = Number(String(row[col.name]).trim().replace(",", "."));
      }
      col.type = "number";
      laporan.kolomAngkaBaru.push(col.name);
    }
  }

  if (paksaAngka) {
    const dipilih = new Set(Array.isArray(kolomAngka) ? kolomAngka : []);
    for (const col of columns) {
      if (!dipilih.has(col.name)) continue;
      let nonAngka = 0;
      for (const row of rows) {
        const v = row[col.name];
        if (kosong(v)) continue;
        const n = typeof v === "number" ? v : angkaValid(v);
        if (n == null) {
          nonAngka += 1;
          row[col.name] = "";
        } else {
          row[col.name] = n;
        }
      }
      col.type = "number";
      laporan.nonAngka[col.name] = nonAngka;
    }
  }

  if (buangKosong) {
    const sisa = rows.filter((row) => namaKolom.some((k) => !kosong(row[k])));
    laporan.kosong = rows.length - sisa.length;
    rows = sisa;
  }

  if (buangDuplikat) {
    const seen = new Set();
    const sisa = [];
    for (const row of rows) {
      const key = JSON.stringify(namaKolom.map((k) => row[k] ?? ""));
      if (seen.has(key)) continue;
      seen.add(key);
      sisa.push(row);
    }
    laporan.duplikat = rows.length - sisa.length;
    rows = sisa;
  }

  if (isiKosong === "hapus") {
    const sisa = rows.filter((row) => namaKolom.every((k) => !kosong(row[k])));
    rows = sisa;
  } else if (isiKosong === "mean" || isiKosong === "median" || isiKosong === "modus") {
    for (const col of columns) {
      if (col.type === "number" && isiKosong !== "modus") {
        const nums = rows.map((r) => r[col.name]).filter((v) => typeof v === "number" && Number.isFinite(v));
        if (!nums.length) continue;
        const isi = isiKosong === "mean" ? nums.reduce((a, b) => a + b, 0) / nums.length : median(nums);
        let n = 0;
        for (const row of rows) {
          if (kosong(row[col.name])) {
            row[col.name] = Math.round(isi * 1e6) / 1e6;
            n += 1;
          }
        }
        if (n) laporan.diisi[col.name] = n;
      } else if (col.type === "string" && isiKosong === "modus") {
        const vals = rows.map((r) => r[col.name]).filter((v) => !kosong(v));
        if (!vals.length) continue;
        const isi = modus(vals);
        let n = 0;
        for (const row of rows) {
          if (kosong(row[col.name])) {
            row[col.name] = isi;
            n += 1;
          }
        }
        if (n) laporan.diisi[col.name] = n;
      }
    }
  }

  laporan.sisaBaris = rows.length;
  return { dataset: { ...(dataset ?? {}), columns, rows }, laporan };
}
