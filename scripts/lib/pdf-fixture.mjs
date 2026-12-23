import { PDFDocument, StandardFonts } from "pdf-lib";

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

/** pagesTeks: array string (satu per halaman) → Buffer PDF dengan teks Helvetica. Untuk fixture & seed. */
export async function buatPdf(pagesTeks) {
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
  return Buffer.from(await doc.save());
}
