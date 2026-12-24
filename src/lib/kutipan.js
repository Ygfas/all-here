import { CHAPTERS, cekUrl } from "./skripsi.js";

const teks = (v) => (typeof v === "string" ? v.trim() : "");

export const GAYA = { apa: "APA", chicago: "Chicago", ieee: "IEEE" };

/** Body request → { error } atau { kutipan } yang sudah bersih. referensi: true → teks kutipan boleh kosong. */
export function validasiKutipan(body) {
  const referensi = body?.referensi === true;
  const text = teks(body?.text);
  if (referensi) {
    if (text.length > 1000) return { error: "Kutipan maksimal 1000 karakter." };
  } else if (text.length < 1 || text.length > 1000) {
    return { error: "Kutipan wajib diisi (maksimal 1000 karakter)." };
  }
  const author = teks(body?.author);
  if (author.length < 1 || author.length > 120) return { error: "Penulis wajib diisi (maksimal 120 karakter)." };
  const title = teks(body?.title);
  if (title.length < 1 || title.length > 200) return { error: "Judul sumber wajib diisi (maksimal 200 karakter)." };
  const year = Number(body?.year);
  if (!Number.isInteger(year) || year < 1000 || year > 2999) {
    return { error: "Tahun wajib 4 digit (mis. 2020)." };
  }
  const source = teks(body?.source);
  if (source.length > 200) return { error: "Sumber maksimal 200 karakter." };
  const page = teks(body?.page);
  if (page.length > 20) return { error: "Halaman maksimal 20 karakter." };
  const link = cekUrl(body?.url);
  if (!link.ok) return { error: "Tautan harus diawali http:// atau https:// (maksimal 500 karakter)." };
  let chapter = "umum";
  if (body?.chapter != null && body.chapter !== "") {
    if (typeof body.chapter !== "string" || !Object.hasOwn(CHAPTERS, body.chapter)) {
      return { error: "Bab tidak dikenal." };
    }
    chapter = body.chapter;
  }
  return {
    kutipan: { text, author, year, title, source: source || null, page: page || null, url: link.url, chapter },
  };
}

const titik = (s) => (/[.?!]$/.test(s) ? s : `${s}.`);

function entriApa(q) {
  let s = `${titik(q.author)} (${q.year}). ${titik(q.title)}`;
  if (q.source) s += ` ${titik(q.source)}`;
  if (q.url) s += ` ${q.url}`;
  return s;
}

function entriChicago(q) {
  let s = `${titik(q.author)} ${titik(q.title)}`;
  s += q.source ? ` ${q.source}, ${q.year}.` : ` ${q.year}.`;
  if (q.url) s += ` ${q.url}`;
  return s;
}

function entriIeee(q, i) {
  let s = `[${i + 1}] ${q.author}, "${q.title.replace(/[.?!]+$/, "")},"`;
  if (q.source) s += ` ${q.source},`;
  s += ` ${q.year}.`;
  if (q.url) s += ` ${q.url}`;
  return s;
}

const kunci = (q) => `${q.author.trim().toLowerCase()}|${q.year}|${q.title.trim().toLowerCase()}`;

/** Sumber unik (penulis+tahun+judul), urut abjad. */
function sumberUnik(quotes = []) {
  const unik = new Map();
  for (const q of quotes) {
    if (!unik.has(kunci(q))) unik.set(kunci(q), q);
  }
  return [...unik.values()].sort((a, b) => {
    const ka = `${a.author} ${a.year} ${a.title}`.toLowerCase();
    const kb = `${b.author} ${b.year} ${b.title}`.toLowerCase();
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
}

/** Daftar pustaka: satu entri per sumber, urut abjad; gaya apa (default) | chicago | ieee. */
export function formatDaftarPustaka(quotes = [], gaya = "apa") {
  const daftar = sumberUnik(quotes);
  if (gaya === "chicago") return daftar.map(entriChicago).join("\n");
  if (gaya === "ieee") return daftar.map(entriIeee).join("\n");
  return daftar.map(entriApa).join("\n");
}

const namaKeluarga = (author) =>
  String(author ?? "")
    .split(/\s*(?:&|\bdan\b|\band\b|,|\bet\s+al\.?)\s*/i)[0]
    .trim();

/** Sitasi dalam teks untuk satu kutipan: apa → (Nama, 2020), chicago → (Nama 2020), ieee → [n]. */
export function sitasiDalamTeks(quotes = [], q, gaya = "apa") {
  if (gaya === "ieee") {
    const i = sumberUnik(quotes).findIndex((u) => kunci(u) === kunci(q));
    return `[${i + 1}]`;
  }
  const nama = namaKeluarga(q?.author);
  return gaya === "chicago" ? `(${nama} ${q?.year})` : `(${nama}, ${q?.year})`;
}

const bib = (s) => String(s ?? "").replace(/[{}]/g, "").trim();

/** Daftar pustaka → BibTeX (satu entri per sumber unik; key penulis+tahun, sufiks a/b bila bentrok). */
export function formatBibTeX(quotes = []) {
  const daftar = sumberUnik(quotes);
  const baseKey = (q) => {
    const nama = namaKeluarga(q.author).replace(/[^A-Za-z0-9]/g, "").toLowerCase() || "sumber";
    return `${nama}${q.year}`;
  };
  const jumlah = new Map();
  for (const q of daftar) jumlah.set(baseKey(q), (jumlah.get(baseKey(q)) ?? 0) + 1);
  const urutan = new Map();

  return daftar
    .map((q) => {
      const base = baseKey(q);
      let key = base;
      if (jumlah.get(base) > 1) {
        const n = urutan.get(base) ?? 0;
        urutan.set(base, n + 1);
        key = `${base}${String.fromCharCode(97 + n)}`;
      }
      const tipe = q.source ? "article" : q.url ? "misc" : "book";
      const fields = [
        ["author", bib(q.author)],
        ["title", bib(q.title)],
        ["year", String(q.year)],
      ];
      if (tipe === "article") fields.push(["journal", bib(q.source)]);
      if (tipe === "book" && q.source) fields.push(["publisher", bib(q.source)]);
      if (q.page) fields.push(["pages", bib(q.page)]);
      if (q.url) fields.push(["url", bib(q.url)]);
      const doi = q.url && /^https?:\/\/(?:dx\.)?doi\.org\//i.test(q.url) ? q.url.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "") : null;
      if (doi) fields.push(["doi", bib(doi)]);
      return `@${tipe}{${key},\n${fields.map(([k, v]) => `  ${k} = {${v}}`).join(",\n")}\n}`;
    })
    .join("\n\n");
}
