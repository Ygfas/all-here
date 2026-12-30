import { decodeEntitas } from "./tautan.js";

const potong = (s, n) => {
  const t = String(s ?? "").trim();
  return t.length > n ? `${t.slice(0, n).trim()}…` : t;
};

/** Alamat IP lokal/privat/loopback/link-local/metadata → true (untuk cegah SSRF). */
export function ipPrivat(ip) {
  let s = String(ip ?? "").trim().toLowerCase();
  if (!s) return true;
  if (s.startsWith("[") && s.endsWith("]")) s = s.slice(1, -1);
  s = s.split("%")[0];
  if (s.startsWith("::ffff:")) s = s.slice(7);

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) {
    const o = s.split(".").map(Number);
    if (o.some((x) => x < 0 || x > 255)) return true;
    const [a, b] = o;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0 && o[2] === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (s.includes(":")) {
    if (s === "::" || s === "::1") return true;
    if (s.startsWith("fe80") || s.startsWith("fc") || s.startsWith("fd") || s.startsWith("ff")) return true;
    if (s.startsWith("64:ff9b:") || s.startsWith("2001:db8")) return true;
    return false;
  }
  return false;
}

/** URL artikel web yang aman diambil: http/https, port standar, bukan host/IP lokal. */
export function urlPublik(input) {
  let u;
  try {
    u = new URL(String(input ?? "").trim());
  } catch {
    return { ok: false, error: "Tautan tidak valid." };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    return { ok: false, error: "Tautan harus diawali http:// atau https://." };
  }
  if (u.username || u.password) return { ok: false, error: "Tautan tidak boleh memuat nama pengguna atau sandi." };
  if (u.port && u.port !== "80" && u.port !== "443") {
    return { ok: false, error: "Hanya port standar web (80/443) yang didukung." };
  }
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!host) return { ok: false, error: "Tautan tidak valid." };
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    return { ok: false, error: "Alamat lokal tidak boleh diambil." };
  }
  if (/^[\d.]+$/.test(host) || host.includes(":")) {
    if (ipPrivat(host)) return { ok: false, error: "Alamat IP lokal/privat tidak boleh diambil." };
  } else if (!host.includes(".")) {
    return { ok: false, error: "Nama host tidak valid." };
  }
  return { ok: true, url: u.toString() };
}

function parseAtribut(tag) {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m;
  while ((m = re.exec(tag))) {
    out[m[1].toLowerCase()] = m[3] ?? m[4] ?? m[5] ?? "";
  }
  return out;
}

function metaTags(html) {
  const out = [];
  const re = /<meta\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) out.push(parseAtribut(m[0]));
  return out;
}

const bersih = (s) =>
  decodeEntitas(String(s ?? ""))
    .replace(/\s+/g, " ")
    .trim();

const teksDariHtml = (fragmen) =>
  bersih(
    String(fragmen ?? "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|blockquote|tr|section)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  );

/**
 * Ekstrak judul, penulis, dan teks artikel dari HTML halaman web (heuristik: og/meta,
 * <article>/<main>, paragraf <p>, fallback teks blok & meta description).
 */
export function ekstrakTeksHalaman(html, url = "") {
  const s = String(html ?? "");
  const metas = metaTags(s);
  const meta = (...keys) => {
    for (const key of keys) {
      const m = metas.find(
        (x) =>
          (x.property && x.property.toLowerCase() === key) ||
          (x.name && x.name.toLowerCase() === key) ||
          (x.itemprop && x.itemprop.toLowerCase() === key),
      );
      if (m?.content) return bersih(m.content);
    }
    return "";
  };

  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    host = "";
  }

  const h1 = s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "";
  const titleTag = s.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const title = potong(meta("og:title", "twitter:title") || bersih(titleTag) || teksDariHtml(h1) || host, 200) || null;

  let author = meta("author", "article:author", "twitter:creator");
  if (/^https?:\/\//i.test(author)) author = "";
  author = potong(author.replace(/^by\s+/i, ""), 120) || null;

  const rootArtikel = s.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];
  const rootMain = s.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  const rootBody = s.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1];
  let root = rootArtikel || rootMain || rootBody || s;
  root = root
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|iframe|form|nav|header|footer|aside|button|select)\b[\s\S]*?<\/\1>/gi, " ");

  const paragraf = [];
  const reP = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let mp;
  while ((mp = reP.exec(root))) {
    const t = teksDariHtml(mp[1]);
    if (t.length >= 30) paragraf.push(t);
  }
  let body = paragraf.join("\n\n");

  if (body.length < 120) {
    const blok = teksDariHtml(root)
      .split(/\n+/)
      .map((x) => x.trim())
      .filter((x) => x.length >= 25)
      .join("\n\n");
    if (blok.length > body.length) body = blok;
  }
  if (!body) body = meta("og:description", "description", "twitter:description");
  if (!body) body = teksDariHtml(root);

  body = body
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 20000);

  return { title, author, body };
}
