import { WIB_OFFSET_MS } from "./deadline.js";
import { tanggalWIB } from "./skripsi.js";

const HARI_MS = 86400000;

/** Template milestone skripsi mundur dari tanggal sidang (ms): 7 item, offset hari dari sidang. */
export function templateMilestone(sidangMs) {
  const daftar = [
    ["Seminar proposal", -100],
    ["Bab 1 selesai", -75],
    ["Bab 2 selesai", -60],
    ["Bab 3 selesai", -45],
    ["Bab 4 selesai", -30],
    ["Bab 5 selesai", -14],
    ["Sidang skripsi", 0],
  ];
  return daftar.map(([title, offset]) => ({ title, due_at: sidangMs + offset * HARI_MS }));
}

/** Label tenggat/milestone: selesai, tanpa tanggal, terlambat, hari ini, ≤7 hari, atau tanggal. */
export function labelMilestone(due_at, done = false, now = Date.now()) {
  if (done) return { teks: "selesai", tone: "green" };
  if (due_at == null) return { teks: "tanpa tanggal", tone: "slate" };
  const hariIni = Math.floor((now + WIB_OFFSET_MS) / HARI_MS);
  const hariDue = Math.floor((due_at + WIB_OFFSET_MS) / HARI_MS);
  const diff = hariDue - hariIni;
  const tgl = tanggalWIB(due_at);
  if (diff < 0) return { teks: `terlambat ${-diff} hari · ${tgl}`, tone: "red" };
  if (diff === 0) return { teks: `hari ini · ${tgl}`, tone: "amber" };
  if (diff <= 7) return { teks: `${diff} hari lagi · ${tgl}`, tone: "cyan" };
  return { teks: tgl, tone: "slate" };
}
