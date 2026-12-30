import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { CHAPTERS } from "./skripsi.js";
import { URUTAN_NASKAH } from "./naskah.js";
import { formatDaftarPustaka } from "./kutipan.js";

const ROMAN = { I: "bab1", II: "bab2", III: "bab3", IV: "bab4", V: "bab5" };

/** Baris judul bab ("BAB I PENDAHULUAN", "Bab 3 Metode") → 'bab1'..'bab5', atau null. */
export function babDariJudul(baris) {
  const s = String(baris ?? "").trim();
  if (!s || s.length > 100) return null;
  const m = s.match(/^(?:bab|chapter)\s+([ivx]+|\d+)\b/i);
  if (!m) return null;
  const kode = m[1].toUpperCase();
  if (/^\d+$/.test(kode)) {
    const n = Number(kode);
    return n >= 1 && n <= 5 ? `bab${n}` : null;
  }
  return ROMAN[kode] ?? null;
}

/**
 * Pecah teks hasil ekstrak Word (.docx) per bab berdasarkan baris judul BAB.
 * Tanpa judul BAB → {adaJudul:false, teks} agar pemanggil menaruhnya di bab aktif.
 * Teks sebelum BAB pertama (abstrak/kata pengantar) masuk ke chapter "umum".
 */
export function pecahBabDocx(teks) {
  const bersih = String(teks ?? "").replace(/\r\n?/g, "\n");
  const baris = bersih.split("\n");
  const peta = new Map();
  let aktif = null;
  let adaJudul = false;
  const sebelum = [];

  for (const b of baris) {
    const ch = babDariJudul(b);
    if (ch) {
      if (!adaJudul) adaJudul = true;
      aktif = ch;
      if (!peta.has(ch)) peta.set(ch, []);
      continue;
    }
    (aktif ? peta.get(aktif) : sebelum).push(b);
  }

  if (!adaJudul) return { adaJudul: false, bab: [], teks: bersih.trim() };

  const bab = [];
  const pre = sebelum.join("\n").trim();
  if (pre) bab.push({ chapter: "umum", body: pre });
  for (const [chapter, arr] of peta.entries()) {
    const body = arr.join("\n").trim();
    if (body) bab.push({ chapter, body });
  }
  return { adaJudul: true, bab };
}

/** Bangun file Word .docx asli dari naskah proyek + daftar pustaka. */
export async function buatDocxNaskah(project, quotes = []) {
  const judul = String(project?.title ?? "").trim() || "Naskah";
  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: judul, bold: true, size: 28 })],
    }),
  ];

  for (const chapter of URUTAN_NASKAH) {
    const row = (project?.naskah ?? []).find((n) => n.chapter === chapter);
    const body = String(row?.body ?? "").trim();
    if (!body) continue;
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
        children: [new TextRun(CHAPTERS[chapter] ?? chapter)],
      }),
    );
    for (const par of body
      .split(/\r?\n+/)
      .map((s) => s.trim())
      .filter(Boolean)) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 120, line: 360 },
          children: [new TextRun(par)],
        }),
      );
    }
  }

  if (quotes.length) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
        children: [new TextRun("Daftar Pustaka")],
      }),
    );
    for (const entri of formatDaftarPustaka(quotes)
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)) {
      children.push(
        new Paragraph({
          spacing: { after: 120, line: 360 },
          indent: { left: 720, hanging: 720 },
          children: [new TextRun(entri)],
        }),
      );
    }
  }

  const doc = new Document({ creator: "All Three", title: judul, sections: [{ children }] });
  return Packer.toBlob(doc);
}
