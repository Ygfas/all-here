import { NextResponse } from "next/server";
import { lookup } from "node:dns/promises";
import { addKorpus, countKorpus, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newKorpusId } from "@/lib/ids.js";
import { ambilTeksTweet, deteksiSource, parseTiktokHtml, rapikanKorpusItem } from "@/lib/tautan.js";
import { ekstrakTeksHalaman, ipPrivat, urlPublik } from "@/lib/halaman.js";

const MAKS_ITEM = 10;
const MAKS_OEMBED = 512 * 1024;
const MAKS_HALAMAN = 1500 * 1024;
const MAKS_REDIRECT = 3;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

async function ambilOembed(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "all-three/0.1" },
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404 || res.status === 400) throw new Error("Post/video tidak ditemukan atau tidak publik.");
  if (res.status === 403 || res.status === 401 || res.status === 429) throw new Error("Platform menolak permintaan (dibatasi).");
  if (!res.ok) throw new Error("Platform mengembalikan galat.");
  const teks = await res.text();
  if (teks.length > MAKS_OEMBED) throw new Error("Respons platform terlalu besar.");
  try {
    return JSON.parse(teks);
  } catch {
    throw new Error("Respons platform tidak dikenali.");
  }
}

async function cekHostPublik(host) {
  const h = String(host ?? "")
    .toLowerCase()
    .replace(/^\[|\]$/g, "");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":")) {
    if (ipPrivat(h)) throw new Error("Alamat IP lokal/privat tidak boleh diambil.");
    return;
  }
  let alamat;
  try {
    alamat = await lookup(h, { all: true, verbatim: true });
  } catch {
    throw new Error("Domain tidak ditemukan.");
  }
  if (!alamat.length) throw new Error("Domain tidak ditemukan.");
  if (alamat.some((a) => ipPrivat(a.address))) throw new Error("Domain mengarah ke alamat lokal/privat.");
}

function rapikanMeta(meta) {
  return {
    author: typeof meta?.author === "string" ? meta.author.trim().slice(0, 120) : null,
    title: typeof meta?.title === "string" ? meta.title.trim().slice(0, 200) : null,
    body: typeof meta?.body === "string" ? meta.body.trim().slice(0, 20000) : "",
  };
}

async function ambilHalamanTiktok(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "id-ID,id;q=0.9,en;q=0.8" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error("TikTok membalas galat.");
  const host = new URL(res.url).hostname.toLowerCase();
  if (!/(^|\.)tiktok\.com$/.test(host)) throw new Error("Tautan TikTok mengarah ke luar TikTok.");
  const teks = await res.text();
  if (teks.length > MAKS_HALAMAN) throw new Error("Respons TikTok terlalu besar.");
  const hasil = parseTiktokHtml(teks);
  if (!hasil) throw new Error("Data video TikTok tidak ditemukan di halaman.");
  return { ...hasil, finalUrl: res.url };
}

async function ambilHalamanWeb(url) {
  let sekarang = urlPublik(url);
  if (!sekarang.ok) throw new Error(sekarang.error);

  let res;
  for (let i = 0; i <= MAKS_REDIRECT; i++) {
    await cekHostPublik(new URL(sekarang.url).hostname);
    res = await fetch(sekarang.url, {
      redirect: "manual",
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
        "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status >= 300 && res.status < 400) {
      const lokasi = res.headers.get("location");
      if (!lokasi || i === MAKS_REDIRECT) throw new Error("Terlalu banyak pengalihan tautan.");
      const berikut = new URL(lokasi, sekarang.url).toString();
      sekarang = urlPublik(berikut);
      if (!sekarang.ok) throw new Error(sekarang.error);
      continue;
    }
    break;
  }

  if (!res.ok) {
    if (res.status === 404) throw new Error("Halaman tidak ditemukan (404).");
    if (res.status === 401 || res.status === 403) throw new Error("Situs menolak akses (dibatasi).");
    if (res.status === 429) throw new Error("Situs membatasi permintaan (coba lagi nanti).");
    throw new Error(`Situs membalas ${res.status}.`);
  }

  const tipe = (res.headers.get("content-type") || "").toLowerCase();
  if (!/^(text\/html|application\/xhtml\+xml|text\/plain)/.test(tipe)) {
    throw new Error("Hanya halaman HTML atau teks yang didukung.");
  }
  const panjang = Number(res.headers.get("content-length") || 0);
  if (panjang > MAKS_HALAMAN) throw new Error("Halaman terlalu besar (maks 1,5 MB).");
  const teks = await res.text();
  if (teks.length > MAKS_HALAMAN) throw new Error("Halaman terlalu besar (maks 1,5 MB).");

  if (tipe.startsWith("text/plain")) {
    const body = teks.trim().slice(0, 20000);
    if (!body) throw new Error("Halaman tidak berisi teks.");
    return { url: sekarang.url, title: new URL(sekarang.url).hostname.replace(/^www\./, ""), author: null, body };
  }
  const hasil = ekstrakTeksHalaman(teks, sekarang.url);
  if (!hasil.body) throw new Error("Teks halaman tidak ditemukan (mungkin butuh login atau JavaScript).");
  return { url: sekarang.url, ...hasil };
}

async function metadata(url, source) {
  if (source === "youtube") {
    const d = await ambilOembed(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`);
    return rapikanMeta({ author: d?.author_name ?? null, title: d?.title ?? null, body: "" });
  }
  if (source === "x") {
    const d = await ambilOembed(`https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=1`);
    return rapikanMeta({ author: d?.author_name ?? null, title: null, body: ambilTeksTweet(d?.html) });
  }
  if (source === "tiktok") {
    let oembed = null;
    let halaman = null;
    let galat = null;
    try {
      oembed = await ambilOembed(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
    } catch (e) {
      galat = e;
    }
    try {
      halaman = await ambilHalamanTiktok(url);
    } catch (e) {
      galat = galat || e;
    }
    if (!oembed && !halaman) throw galat || new Error("TikTok tidak bisa diambil (dibatasi atau post tidak publik).");
    return {
      url: halaman?.finalUrl || url,
      ...rapikanMeta({
        author: halaman?.author ?? oembed?.author_name ?? null,
        title: halaman?.title ?? oembed?.title ?? null,
        body: halaman?.body ?? "",
      }),
    };
  }
  if (source === "web") {
    const h = await ambilHalamanWeb(url);
    return { url: h.url, ...rapikanMeta(h) };
  }
  throw new Error("Hanya tautan YouTube, TikTok, X, atau halaman web http(s) yang dikenali.");
}

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa mengambil tautan.", 403);
  }
  const urls = Array.isArray(body?.urls) ? body.urls.map((u) => String(u ?? "").trim()).filter(Boolean) : [];
  if (!urls.length || urls.length > MAKS_ITEM) return fail(`Kirim 1–${MAKS_ITEM} tautan per ambil.`);

  const sisaKuota = 200 - (await countKorpus(id));
  const created = [];
  const gagal = [];
  for (const url of urls) {
    if (created.length >= sisaKuota) {
      gagal.push({ url, alasan: "Kuota korpus proyek (200 item) sudah penuh." });
      continue;
    }
    let source = deteksiSource(url);
    if (!source) {
      const cek = urlPublik(url);
      if (!cek.ok) {
        gagal.push({ url, alasan: cek.error });
        continue;
      }
      source = "web";
    }
    try {
      const { url: urlFinal, ...meta } = await metadata(url, source);
      const it = rapikanKorpusItem({ url: urlFinal || url, source, ...meta });
      if (it.error) {
        gagal.push({ url, alasan: it.error });
        continue;
      }
      created.push({ id: newKorpusId(), ...it, createdAt: Date.now() + created.length });
    } catch (e) {
      const alasan =
        e?.name === "TimeoutError" || e?.name === "AbortError" ? "Situs tidak merespons." : e?.message || "Gagal mengambil metadata.";
      gagal.push({ url, alasan });
    }
  }

  if (!created.length) {
    return NextResponse.json({ error: "Tidak ada tautan yang berhasil diambil.", gagal }, { status: 400 });
  }
  await addKorpus(id, created);
  return NextResponse.json({ created, gagal }, { status: 201 });
}
