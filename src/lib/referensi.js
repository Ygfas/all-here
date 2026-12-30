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

const tanpaTag = (s) => String(s ?? "").replace(/<[^>]+>/g, " ");

function penulisGabung(authors) {
  const list = (Array.isArray(authors) ? authors : []).map((a) => potong(tanpaTag(a), 80)).filter(Boolean);
  if (!list.length) return "";
  if (list.length === 1) return potong(list[0], 120);
  return potong(`${list.slice(0, 2).join(", ")} dkk.`, 120);
}

/** Satu hasil OpenAlex → bentuk referensi {author, year, title, source, page, url}. */
export function petakanOpenAlex(work) {
  if (!work || typeof work !== "object") return null;
  const authors = (work.authorships ?? []).map((x) => x?.author?.display_name).filter(Boolean);
  const sumber = work.primary_location?.source?.display_name || work.host_venue?.display_name || work.type || "";
  const doi = typeof work.doi === "string" ? work.doi : "";
  const id = typeof work.id === "string" && work.id.startsWith("https://openalex.org/") ? work.id : "";
  return rapikan({
    author: penulisGabung(authors),
    year: work.publication_year ?? work.publication_date,
    title: tanpaTag(work.title || work.display_name),
    source: tanpaTag(sumber),
    page: "",
    url: doi ? "" : id,
    doi,
  });
}

/** Satu item Crossref → bentuk referensi yang sama. */
export function petakanCrossref(item) {
  if (!item || typeof item !== "object") return null;
  const authors = (item.author ?? [])
    .map((a) => [a?.given, a?.family].filter(Boolean).join(" ").trim())
    .filter(Boolean);
  const judul = Array.isArray(item.title) ? item.title[0] : item.title;
  const tahun =
    item.issued?.["date-parts"]?.[0]?.[0] ??
    item.published?.["date-parts"]?.[0]?.[0] ??
    item.created?.["date-parts"]?.[0]?.[0];
  const sumber = Array.isArray(item["container-title"]) ? item["container-title"][0] : item["container-title"] || item.publisher || "";
  return rapikan({
    author: penulisGabung(authors),
    year: tahun,
    title: tanpaTag(judul),
    source: tanpaTag(sumber),
    page: "",
    url: item.DOI ? "" : item.URL || "",
    doi: item.DOI || "",
  });
}

/**
 * Cari referensi akademik publik: OpenAlex dulu, fallback Crossref bila kosong/gagal.
 * Tidak butuh API key; mengembalikan {sumber, hasil} atau {error}.
 */
export async function cariReferensi(q, { limit = 6, fetchImpl = fetch } = {}) {
  const kata = potong(q, 120);
  if (kata.length < 2) return { error: "Kata kunci minimal 2 karakter." };
  const n = Math.max(1, Math.min(10, Number(limit) || 6));
  const mailto = "all-three@example.com";
  const ambil = async (url) => {
    const res = await fetchImpl(url, {
      headers: { Accept: "application/json", "User-Agent": "all-three/0.1" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  let hasil = [];
  try {
    const data = await ambil(
      `https://api.openalex.org/works?search=${encodeURIComponent(kata)}&per-page=${n}&mailto=${mailto}`,
    );
    hasil = (data?.results ?? []).map(petakanOpenAlex).filter(Boolean);
    if (hasil.length) return { sumber: "openalex", hasil: saringReferensiBaru(hasil, []).slice(0, n) };
  } catch {
    /* coba fallback */
  }

  try {
    const data = await ambil(
      `https://api.crossref.org/works?query=${encodeURIComponent(kata)}&rows=${n}&mailto=${mailto}`,
    );
    hasil = (data?.message?.items ?? []).map(petakanCrossref).filter(Boolean);
    return { sumber: "crossref", hasil: saringReferensiBaru(hasil, []).slice(0, n) };
  } catch {
    return { error: "Layanan referensi (OpenAlex/Crossref) tidak merespons. Coba lagi nanti." };
  }
}
