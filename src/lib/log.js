import { WIB_OFFSET_MS } from "./deadline.js";

const HARI_MS = 86400000;
const hariKe = (now) => Math.floor((now + WIB_OFFSET_MS) / HARI_MS);
const stringHari = (dayNum) => {
  const d = new Date(dayNum * HARI_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
};

/** Tanggal WIB "YYYY-MM-DD" untuk epoch ms. */
export function hariWIB(now = Date.now()) {
  return stringHari(hariKe(now));
}

/**
 * logs: [{day, words, minutes}] → { hariIni, streak, deret (n hari terakhir, terlama dulu), total }.
 * Streak = hari berurutan dengan words > 0; kalau hari ini belum diisi, dihitung sampai kemarin.
 */
export function ringkasLog(logs = [], now = Date.now(), hari = 14) {
  const peta = new Map(logs.map((l) => [l.day, l]));
  const hariIniNum = hariKe(now);
  const ini = peta.get(stringHari(hariIniNum));

  let mulai = hariIniNum;
  if (!((peta.get(stringHari(mulai))?.words ?? 0) > 0)) mulai -= 1;
  let streak = 0;
  while ((peta.get(stringHari(mulai - streak))?.words ?? 0) > 0) streak++;

  const deret = [];
  for (let i = hari - 1; i >= 0; i--) {
    const dayNum = hariIniNum - i;
    const day = stringHari(dayNum);
    const l = peta.get(day);
    deret.push({ day, words: l?.words ?? 0, minutes: l?.minutes ?? 0 });
  }
  return {
    hariIni: { words: ini?.words ?? 0, minutes: ini?.minutes ?? 0 },
    streak,
    deret,
    total: deret.reduce((n, d) => n + d.words, 0),
  };
}
