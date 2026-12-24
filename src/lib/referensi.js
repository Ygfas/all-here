import { cekUrl } from "./skripsi.js";

const potong = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

function penulisPertama(a) {
  const tanpaKurung = String(a ?? "").replace(/[{}]/g, "");
  const first = tanpaKurung.split(/\s+and\s+|;\s*/i)[0] ?? "";
  return potong(first, 120);
}

function tahunDari(v) {
  const m = String(v ?? "").match(/(\d{4})/);
  const y = m ? Number(m[1]) : NaN;
  return Number.isInteger(y) && y >= 1000 && y <= 2999 ? y : null;
}

function urlAman(v, doi) {
  const raw = potong(v, 500);
  if (raw) {
    const c = cekUrl(raw);
    if (c.ok) return c.url;
  }
  const d = potong(doi, 200);
  if (d) return `https://doi.org/${d.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")}`;
  return null;
}

function rapikan({ author, year, title, source, page, url, doi }) {
  const a = penulisPertama(author);
  const t = potong(title, 200);
  const y = tahunDari(year);
  if (!a || !t || !y) return null;
  return {
    author: a,
    year: y,
    title: t,
    source: potong(source, 200) || null,
    page: potong(page, 20) || null,
    url: urlAman(url, doi),
  };
}

/** Isi .bib → [{author, year, title, source, page, url}] (entri tanpa penulis/judul/tahun dilewati). */
export function parseBibTeX(text) {
  const out = [];
  const src = String(text ?? "");
  const reEntry = /@(\w+)\s*\{\s*[^,]*,\s*/g;
  let m;
  while ((m = reEntry.exec(src))) {
    const start = reEntry.lastIndex;
    let depth = 1;
    let i = start;
    while (i < src.length && depth > 0) {
      if (src[i] === "{") depth++;
      else if (src[i] === "}") depth--;
      i++;
    }
    const body = src.slice(start, i - 1);
    reEntry.lastIndex = i;
    const field = (name) => {
      const fm = body.match(new RegExp(`\\b${name}\\s*=\\s*(?:\\{([^}]*)\\}|"([^"]*)"|(\\d+))`, "i"));
      return fm ? String(fm[1] ?? fm[2] ?? fm[3] ?? "").replace(/[{}]/g, "").trim() : "";
    };
    const item = rapikan({
      author: field("author"),
      year: field("year") || field("date"),
      title: field("title"),
      source: field("journal") || field("booktitle") || field("publisher") || field("school"),
      page: field("pages"),
      url: field("url"),
      doi: field("doi"),
    });
    if (item) out.push(item);
  }
  return out;
}

/** Isi .ris → daftar referensi yang sama bentuknya dengan parseBibTeX. */
export function parseRIS(text) {
  const out = [];
  const records = String(text ?? "").split(/^ER\s{2}-.*$/m);
  for (const rec of records) {
    const ambil = (tags) => {
      for (const line of rec.split(/\r?\n/)) {
        const m = line.match(/^([A-Z]{2})\s{2}-\s?(.*)$/);
        if (m && tags.includes(m[1]) && m[2].trim()) return m[2].trim();
      }
      return "";
    };
    const author = ambil(["AU", "A1"]);
    const title = ambil(["TI", "T1"]);
    if (!author && !title) continue;
    const item = rapikan({
      author,
      year: ambil(["PY", "Y1", "DA"]),
      title,
      source: ambil(["JO", "JF", "T2", "PB"]),
      page: ambil(["SP"]),
      url: ambil(["UR"]),
      doi: ambil(["DO"]),
    });
    if (item) out.push(item);
  }
  return out;
}

/** Deteksi format (BibTeX / RIS) lalu parse jadi daftar referensi. */
export function parseReferensi(text) {
  const src = String(text ?? "");
  if (!src.trim()) return { items: [] };
  const ris = /^\s*(TY|ER)\s{2}-/m.test(src);
  const bib = /@\w+\s*\{/.test(src);
  let items = [];
  if (ris) items = items.concat(parseRIS(src));
  if (bib) items = items.concat(parseBibTeX(src));
  return { items };
}

const kunci = (x) =>
  `${String(x.author ?? "").trim().toLowerCase()}|${Number(x.year)}|${String(x.title ?? "").trim().toLowerCase()}`;

/** Buang referensi yang sudah ada di daftar kutipan + dedupe dalam satu impor. */
export function saringReferensiBaru(items = [], quotes = []) {
  const ada = new Set(quotes.map(kunci));
  const out = [];
  for (const it of items) {
    const k = kunci(it);
    if (ada.has(k)) continue;
    ada.add(k);
    out.push(it);
  }
  return out;
}
