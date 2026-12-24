import { cekUrl } from "./skripsi.js";

/** "10.1000/xyz", "doi:10.1000/xyz", "https://doi.org/10.1000/xyz" → DOI bersih, atau null. */
export function parseDoi(input) {
  const s = String(input ?? "")
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "")
    .trim();
  if (s.length > 300 || !/^10\.\d{4,9}\/\S+$/.test(s)) return null;
  return s;
}

/** Metadata CrossRef (message) → referensi siap simpan (bentuk sama dengan impor BibTeX/RIS), atau null. */
export function crossrefKeReferensi(work) {
  if (!work || typeof work !== "object") return null;
  const penulis = Array.isArray(work.author) ? work.author : [];
  const a = penulis[0] ?? {};
  const author = ([a.family, a.given].filter(Boolean).join(", ") || (typeof a.name === "string" ? a.name : ""))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  const title = (Array.isArray(work.title) ? String(work.title[0] ?? "") : "").replace(/\s+/g, " ").trim().slice(0, 200);
  const parts = work.issued?.["date-parts"]?.[0] ?? work.published?.["date-parts"]?.[0] ?? [];
  const year = Number(parts[0]);
  if (!author || !title || !Number.isInteger(year) || year < 1000 || year > 2999) return null;
  const source = String(work["container-title"]?.[0] ?? work.publisher ?? "").trim().slice(0, 200);
  const page = String(work.page ?? "").trim().slice(0, 20);
  const doiUrl = work.DOI ? `https://doi.org/${work.DOI}` : work.URL;
  const link = cekUrl(doiUrl);
  return {
    text: "",
    author,
    year,
    title,
    source: source || null,
    page: page || null,
    url: link.ok ? link.url : null,
    referensi: true,
  };
}
