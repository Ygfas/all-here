const MIN_KEEP = 80;

/** Halaman PDF → potongan ±900 char dengan tumpang tindih 150 char, mempertahankan nomor halaman. */
export function chunkPages(pages, { size = 900, overlap = 150 } = {}) {
  const out = [];
  for (const { page, text } of pages) {
    const clean = String(text ?? "").replace(/\s+/g, " ").trim();
    if (!clean) continue;

    const own = [];
    if (clean.length <= size) {
      own.push({ page, text: clean });
    } else {
      let start = 0;
      while (start < clean.length) {
        let end = Math.min(start + size, clean.length);
        if (end < clean.length) {
          const from = Math.max(start, end - 200);
          const window = clean.slice(from, end);
          const cut = Math.max(window.lastIndexOf(". "), window.lastIndexOf("! "), window.lastIndexOf("? "));
          if (cut >= 0) {
            end = from + cut + 1;
          } else {
            const sp = clean.lastIndexOf(" ", end);
            if (sp > start + size * 0.5) end = sp;
          }
        }
        own.push({ page, text: clean.slice(start, end).trim() });
        if (end >= clean.length) break;
        start = Math.max(start + 1, end - overlap);
      }
    }

    out.push(
      ...own.filter((c) => c.text.length > 0).filter((c) => c.text.length >= MIN_KEEP || (own.length === 1 && c.text.length >= 20)),
    );
  }
  return out;
}

export function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function topK(queryVec, items, k = 5) {
  return items
    .map((it) => ({ ...it, score: cosine(queryVec, it.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
