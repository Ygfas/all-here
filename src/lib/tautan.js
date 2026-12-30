export const SOURCES = { youtube: "YouTube", tiktok: "TikTok", x: "X", manual: "Manual", web: "Web" };

const hostBersih = (hostname) => String(hostname ?? "").toLowerCase().replace(/^(www|m|mobile)\./, "");

/** URL http(s) → 'youtube' | 'tiktok' | 'x' bila itu tautan video/post satuan, atau null. */
export function deteksiSource(input) {
  let u;
  try {
    u = new URL(String(input ?? "").trim());
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = hostBersih(u.hostname);
  const path = u.pathname;

  if (host === "youtu.be") {
    return /^\/[A-Za-z0-9_-]{11}/.test(path) ? "youtube" : null;
  }
  if (host === "youtube.com") {
    if (path === "/watch" && /^[A-Za-z0-9_-]{11}$/.test(u.searchParams.get("v") ?? "")) return "youtube";
    if (/^\/(shorts|live|embed|v)\/[A-Za-z0-9_-]{11}/.test(path)) return "youtube";
    return null;
  }
  if (host === "tiktok.com" || host === "vm.tiktok.com" || host === "vt.tiktok.com") {
    if (/^\/@[^/]+\/video\/\d+/.test(path)) return "tiktok";
    if (/^\/[A-Za-z0-9_-]{5,}\/?$/.test(path)) return "tiktok";
    return null;
  }
  if (host === "x.com" || host === "twitter.com") {
    if (/^\/[^/]+\/status\/\d+/.test(path)) return "x";
    if (/^\/i\/web\/status\/\d+/.test(path)) return "x";
    return null;
  }
  return null;
}

const ENTITAS = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntitas(s) {
  return String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, k) => {
    if (k[0] === "#") {
      const code = k[1].toLowerCase() === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    }
    return ENTITAS[k.toLowerCase()] ?? m;
  });
}

/** HTML oEmbed X (blockquote.twitter-tweet) → teks post polos. */
export function ambilTeksTweet(html) {
  const s = String(html ?? "");
  const m = s.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (!m) return "";
  return decodeEntitas(m[1].replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 20000);
}

const teks = (v) => (typeof v === "string" ? v.trim() : "");

/** HTML watch TikTok → {title, author, body} dari __UNIVERSAL_DATA_FOR_REHYDRATION__, atau null. */
export function parseTiktokHtml(html) {
  const m = String(html ?? "").match(/<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return null;
  let data;
  try {
    data = JSON.parse(m[1]);
  } catch {
    return null;
  }
  const item = data?.__DEFAULT_SCOPE__?.["webapp.video-detail"]?.itemInfo?.itemStruct;
  if (!item) return null;
  const desc = teks(item.desc);
  const uniqueId = teks(item.author?.uniqueId);
  const author = teks(item.author?.nickname) || uniqueId;
  const title = desc ? desc.slice(0, 200) : uniqueId ? `TikTok @${uniqueId}`.slice(0, 200) : null;
  return { title, author: author ? author.slice(0, 120) : null, body: desc.slice(0, 20000) };
}

/** Satu item korpus mentah → {url, source, author, title, body} atau {error}. */
export function rapikanKorpusItem(raw) {
  const url = teks(raw?.url);
  if (url.length < 8 || url.length > 500) return { error: "Tautan wajib diisi (maksimal 500 karakter)." };
  let u;
  try {
    u = new URL(url);
  } catch {
    return { error: "Tautan tidak valid." };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { error: "Tautan harus diawali http:// atau https://." };

  const detected = deteksiSource(url);
  const source = typeof raw?.source === "string" && Object.hasOwn(SOURCES, raw.source) ? raw.source : detected;
  if (!source) return { error: "Hanya tautan YouTube, TikTok, X, atau halaman web http(s) yang dikenali." };

  const author = teks(raw?.author);
  if (author.length > 120) return { error: "Penulis maksimal 120 karakter." };
  const title = teks(raw?.title);
  if (title.length > 200) return { error: "Judul maksimal 200 karakter." };
  const body = typeof raw?.body === "string" ? raw.body.trim() : "";
  if (body.length > 20000) return { error: "Teks korpus maksimal 20.000 karakter." };
  return { url: u.toString().replace(/\/$/, ""), source, author: author || null, title: title || null, body };
}
