import { describe, it, expect } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { extractPdfPages } from "../src/lib/pdf.js";

function wrap(text, lebar = 80) {
  const lines = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    if ((cur + " " + w).trim().length > lebar) {
      lines.push(cur.trim());
      cur = w;
    } else {
      cur = (cur + " " + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

async function buatPdf(pagesTeks) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const teks of pagesTeks) {
    const page = doc.addPage([595, 842]);
    let y = 800;
    for (const line of wrap(teks)) {
      page.drawText(line, { x: 40, y, size: 11, font });
      y -= 16;
    }
  }
  return doc.save();
}

const TEKS1 =
  "Penelitian ini menguji hubungan antara jam belajar dan nilai mahasiswa. Data dikumpulkan dari enam puluh mahasiswa program sarjana. Hasil analisis menunjukkan korelasi positif sedang antara kedua variabel tersebut.";
const TEKS2 = "Halaman kedua berisi daftar pustaka dan lampiran kuesioner penelitian yang dipakai.";

describe("extractPdfPages", () => {
  it("mengekstrak teks per halaman", async () => {
    const buf = await buatPdf([TEKS1, TEKS2]);
    const pages = await extractPdfPages(buf);
    expect(pages).toHaveLength(2);
    expect(pages[0].page).toBe(1);
    expect(pages[0].text).toContain("jam belajar");
    expect(pages[1].text).toContain("daftar pustaka");
  });

  it("menolak buffer bukan PDF", async () => {
    await expect(extractPdfPages(Buffer.from("ini bukan pdf sama sekali"))).rejects.toThrow(/bukan PDF/i);
  });

  it("menolak PDF tanpa teks yang cukup (hasil scan)", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    const buf = await doc.save();
    await expect(extractPdfPages(buf)).rejects.toThrow(/hasil scan/i);
  });
});
