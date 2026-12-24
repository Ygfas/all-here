const teks = (v) => (typeof v === "string" ? v.trim() : "");

/** Satu kode kualitatif mentah → {code, quote, source, theme} atau {error}. */
export function rapikanKode(raw) {
  const code = teks(raw?.code);
  if (code.length < 1 || code.length > 60) return { error: "Kode wajib diisi (maksimal 60 karakter)." };
  const quote = teks(raw?.quote);
  if (quote.length < 1 || quote.length > 2000) return { error: "Kutipan wajib diisi (maksimal 2.000 karakter)." };
  const source = teks(raw?.source);
  if (source.length > 120) return { error: "Sumber maksimal 120 karakter." };
  const theme = teks(raw?.theme);
  if (theme.length > 120) return { error: "Tema maksimal 120 karakter." };
  return { code, quote, source: source || null, theme: theme || null };
}

const labelTema = (t) => t || "Tanpa tema";

/** items → [{theme, jumlah, kode: [{code, jumlah, items}]}] urut tema lalu kode. */
export function ringkasKoding(items = []) {
  const map = new Map();
  for (const it of items) {
    const t = labelTema(it.theme);
    const c = it.code;
    if (!map.has(t)) map.set(t, new Map());
    const byCode = map.get(t);
    if (!byCode.has(c)) byCode.set(c, []);
    byCode.get(c).push(it);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "id"))
    .map(([theme, byCode]) => {
      const kode = [...byCode.entries()]
        .sort(([a], [b]) => a.localeCompare(b, "id"))
        .map(([code, list]) => ({ code, jumlah: list.length, items: list }));
      return { theme, jumlah: kode.reduce((s, k) => s + k.jumlah, 0), kode };
    });
}

/** Matriks tema × sumber (jumlah kutipan). */
export function matriksKoding(items = []) {
  const kolom = [...new Set(items.map((it) => it.source || "Tanpa sumber"))].sort((a, b) => a.localeCompare(b, "id"));
  const baris = ringkasKoding(items).map((g) => {
    const sel = {};
    for (const k of g.kode) {
      for (const it of k.items) {
        const s = it.source || "Tanpa sumber";
        sel[s] = (sel[s] ?? 0) + 1;
      }
    }
    return { theme: g.theme, sel, total: g.jumlah };
  });
  return { kolom, baris };
}

/** Ringkasan koding → teks Markdown siap tempel ke Bab 4. */
export function formatKodingMarkdown(items = []) {
  if (!items.length) return "";
  return ringkasKoding(items)
    .map((g) => {
      const kode = g.kode
        .map((k) => {
          const list = k.items
            .map((it) => `  - "${it.quote}"${it.source ? ` (${it.source})` : ""}`)
            .join("\n");
          return `### ${k.code} (${k.jumlah})\n${list}`;
        })
        .join("\n\n");
      return `## Tema: ${g.theme} (${g.jumlah} kutipan)\n\n${kode}`;
    })
    .join("\n\n");
}
