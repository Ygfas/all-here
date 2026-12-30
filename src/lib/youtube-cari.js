import { decodeEntitas } from "./tautan.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

/** Ambil objek JSON setelah penanda (mis. "var ytInitialData = ") dengan pemindai kurung kurawal. */
export function ambilJsonSetelah(html, penanda) {
  const s = String(html ?? "");
  const i = s.indexOf(penanda);
  if (i < 0) return null;
  const start = s.indexOf("{", i + penanda.length - 1);
  if (start < 0) return null;
  let depth = 0;
  let dalamString = false;
  let escape = false;
  for (let k = start; k < s.length; k++) {
    const ch = s[k];
    if (dalamString) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === '"') dalamString = false;
      continue;
    }
    if (ch === '"') dalamString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(s.slice(start, k + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

const teks = (s) => decodeEntitas(String(s ?? "")).replace(/\s+/g, " ").trim();

/** HTML hasil pencarian YouTube (ytInitialData) → daftar video [{url, videoId, title, author, durasi, views, published, deskripsi}]. */
export function parseHasilYoutube(html, maks = 8) {
  const data = ambilJsonSetelah(html, "var ytInitialData = ");
  if (!data) return [];
  const batas = Math.max(1, Math.min(20, Number(maks) || 8));
  const sections =
    data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents ?? [];
  const out = [];
  const ada = new Set();
  for (const s of sections) {
    for (const c of s?.itemSectionRenderer?.contents ?? []) {
      const v = c?.videoRenderer;
      if (!v) continue;
      const videoId = String(v.videoId ?? "");
      if (!/^[\w-]{11}$/.test(videoId) || ada.has(videoId)) continue;
      const title = teks(v.title?.runs?.map((r) => r.text).join("") || v.title?.simpleText || "").slice(0, 200);
      if (!title) continue;
      ada.add(videoId);
      const author = teks(v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || "").slice(0, 120);
      const deskripsi = teks(
        v.detailedMetadataSnippets?.[0]?.snippetText?.runs?.map((r) => r.text).join("") ||
          v.descriptionSnippet?.runs?.map((r) => r.text).join("") ||
          "",
      ).slice(0, 200);
      out.push({
        url: `https://www.youtube.com/watch?v=${videoId}`,
        videoId,
        title,
        author: author || null,
        durasi: teks(v.lengthText?.simpleText).slice(0, 20) || null,
        views: teks(v.viewCountText?.simpleText || v.shortViewCountText?.simpleText).slice(0, 40) || null,
        published: teks(v.publishedTimeText?.simpleText).slice(0, 40) || null,
        deskripsi: deskripsi || null,
      });
      if (out.length >= batas) return out;
    }
  }
  return out;
}

/** Cari video YouTube publik (tanpa API key) dari HTML hasil pencarian; {hasil} atau {error}. */
export async function cariVideoYoutube(q, { limit = 6, fetchImpl = fetch } = {}) {
  const kata = String(q ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (kata.length < 2) return { error: "Kata kunci minimal 2 karakter." };
  const n = Math.max(1, Math.min(8, Number(limit) || 6));
  try {
    const res = await fetchImpl(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(kata)}&hl=id&gl=ID`,
      {
        headers: { "User-Agent": UA, "Accept-Language": "id-ID,id;q=0.9,en;q=0.8" },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    if (html.length > 2500000) return { error: "Halaman pencarian YouTube terlalu besar." };
    return { hasil: parseHasilYoutube(html, n) };
  } catch {
    return { error: "Pencarian YouTube tidak merespons. Coba lagi nanti." };
  }
}
