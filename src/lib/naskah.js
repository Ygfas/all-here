import { CHAPTERS } from "./skripsi.js";
import { cekKonsistensi } from "./sitasi.js";
import { formatDaftarPustaka } from "./kutipan.js";

export const URUTAN_NASKAH = ["bab1", "bab2", "bab3", "bab4", "bab5", "umum"];

/** Hitung kata (dipisah spasi/baris). */
export function hitungKata(text) {
  const s = String(text ?? "").trim();
  return s ? s.split(/\s+/).filter(Boolean).length : 0;
}

/** Body + target satu bab → {chapter, body, target} atau {error}. */
export function rapikanNaskah(raw) {
  const chapter = raw?.chapter;
  if (typeof chapter !== "string" || !Object.hasOwn(CHAPTERS, chapter)) return { error: "Bab tidak dikenal." };
  const body = typeof raw?.body === "string" ? raw.body : "";
  if (body.length > 300000) return { error: "Naskah bab maksimal 300.000 karakter." };
  const target = Number(raw?.target ?? 0);
  if (!Number.isInteger(target) || target < 0 || target > 1000000) return { error: "Target kata harus bilangan bulat 0–1.000.000." };
  return { chapter, body, target };
}

/** {naskah:[...]} → per bab (urut) + total kata & target. */
export function ringkasNaskah(project) {
  const list = project?.naskah ?? [];
  const perBab = URUTAN_NASKAH.map((chapter) => {
    const row = list.find((n) => n.chapter === chapter);
    const kata = hitungKata(row?.body ?? "");
    const target = row?.target ?? 0;
    const persen = target > 0 ? Math.min(100, Math.round((kata / target) * 100)) : 0;
    return { chapter, kata, target, persen, terisi: Boolean(row?.body?.trim()) };
  });
  return {
    perBab,
    totalKata: perBab.reduce((s, b) => s + b.kata, 0),
    totalTarget: perBab.reduce((s, b) => s + b.target, 0),
  };
}

/** Sisipkan teks pada posisi kursor (posisi di-clamp ke panjang teks). */
export function sisipTeks(teks, sisipan, posisi) {
  const s = String(teks ?? "");
  const p = Math.max(0, Math.min(s.length, Number.isFinite(posisi) ? Math.trunc(posisi) : s.length));
  return `${s.slice(0, p)}${sisipan}${s.slice(p)}`;
}

/** Cek sitasi di semua naskah bab terhadap daftar pustaka proyek (pakai cekKonsistensi). */
export function cekSitasiNaskah(project) {
  const chunks = URUTAN_NASKAH.map((chapter) => {
    const row = (project?.naskah ?? []).find((n) => n.chapter === chapter);
    const text = (row?.body ?? "").trim();
    return text ? { text, title: CHAPTERS[chapter], page: null } : null;
  }).filter(Boolean);
  return cekKonsistensi(chunks, project?.quotes ?? []);
}

/** Gabungkan naskah semua bab jadi Markdown (bab berisi saja) + daftar pustaka bila ada. */
export function formatNaskahMarkdown(project, quotes = []) {
  const judul = project?.title?.trim() || "Naskah";
  const bagian = URUTAN_NASKAH.map((chapter) => {
    const row = (project?.naskah ?? []).find((n) => n.chapter === chapter);
    const body = (row?.body ?? "").trim();
    if (!body) return null;
    return `## ${CHAPTERS[chapter]}\n\n${body}`;
  }).filter(Boolean);
  const pustaka = quotes.length ? `## Daftar Pustaka\n\n${formatDaftarPustaka(quotes)}` : "";
  return `# ${judul}\n\n${[...bagian, pustaka].filter(Boolean).join("\n\n")}\n`;
}

/** Bungkus Markdown naskah jadi HTML siap dibuka Word (.doc), plus daftar pustaka bila ada. */
export function naskahKeHtml(project, quotes = []) {
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const judul = esc(project?.title?.trim() || "Naskah");
  const bagian = URUTAN_NASKAH.map((chapter) => {
    const row = (project?.naskah ?? []).find((n) => n.chapter === chapter);
    const body = (row?.body ?? "").trim();
    if (!body) return "";
    const par = body
      .split(/\r?\n{2,}/)
      .map((p) => `<p>${esc(p).replace(/\r?\n/g, "<br>")}</p>`)
      .join("\n");
    return `<h1>${esc(CHAPTERS[chapter])}</h1>\n${par}`;
  })
    .filter(Boolean)
    .join("\n");
  const pustaka = quotes.length
    ? `<h1>Daftar Pustaka</h1>\n${formatDaftarPustaka(quotes)
        .split("\n")
        .map((e) => `<p style="text-indent:-1.27cm;margin-left:1.27cm">${esc(e)}</p>`)
        .join("\n")}`
    : "";
  const isi = [bagian, pustaka].filter(Boolean).join("\n");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${judul}</title><style>body{font-family:'Times New Roman',serif;font-size:12pt;line-height:1.5;margin:2.5cm}h1{font-size:14pt}p{text-align:justify}</style></head><body><h1 style="text-align:center">${judul}</h1>\n${isi}</body></html>`;
}
