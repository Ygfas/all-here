let pdfjs = null;

async function loadPdfjs() {
  if (!pdfjs) pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  return pdfjs;
}

export function joinItems(items) {
  let text = "";
  for (const it of items) {
    if (typeof it.str !== "string") continue;
    text += it.str;
    text += it.hasEOL ? "\n" : " ";
  }
  return text
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const MAX_PAGES = 80;
const MIN_CHARS = 200;

/** Buffer PDF → [{page, text}] per halaman. Tolak > 80 halaman dan PDF tanpa teks (hasil scan). */
export async function extractPdfPages(buffer) {
  const lib = await loadPdfjs();
  let doc;
  try {
    doc = await lib.getDocument({
      data: new Uint8Array(buffer),
      useWorkerFetch: false,
      isEvalSupported: false,
      disableFontFace: true,
    }).promise;
  } catch {
    throw new Error("File bukan PDF yang valid.");
  }
  if (doc.numPages > MAX_PAGES) throw new Error("PDF terlalu panjang (maksimal 80 halaman).");

  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push({ page: i, text: joinItems(content.items) });
  }
  const total = pages.reduce((n, p) => n + p.text.length, 0);
  if (total < MIN_CHARS) {
    throw new Error("PDF tidak berisi teks yang bisa dibaca (kemungkinan hasil scan).");
  }
  return pages;
}
