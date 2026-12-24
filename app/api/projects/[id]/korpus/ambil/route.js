import { NextResponse } from "next/server";
import { addKorpus, countKorpus, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newKorpusId } from "@/lib/ids.js";
import { ambilTeksTweet, deteksiSource, rapikanKorpusItem } from "@/lib/tautan.js";

const MAKS_ITEM = 10;
const MAKS_BYTES = 512 * 1024;

async function ambilOembed(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "all-three/0.1" },
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404 || res.status === 400) throw new Error("Post/video tidak ditemukan atau tidak publik.");
  if (res.status === 403 || res.status === 401 || res.status === 429) throw new Error("Platform menolak permintaan (dibatasi).");
  if (!res.ok) throw new Error("Platform mengembalikan galat.");
  const teks = await res.text();
  if (teks.length > MAKS_BYTES) throw new Error("Respons platform terlalu besar.");
  try {
    return JSON.parse(teks);
  } catch {
    throw new Error("Respons platform tidak dikenali.");
  }
}

async function metadata(url, source) {
  if (source === "youtube") {
    const d = await ambilOembed(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`);
    return { author: d?.author_name ?? null, title: d?.title ?? null, body: "" };
  }
  if (source === "x") {
    const d = await ambilOembed(`https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=1`);
    return { author: d?.author_name ?? null, title: null, body: ambilTeksTweet(d?.html) };
  }
  if (source === "tiktok") {
    const d = await ambilOembed(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
    return { author: d?.author_name ?? null, title: d?.title ?? null, body: "" };
  }
  throw new Error("Hanya tautan YouTube, TikTok, atau X yang dikenali.");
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
    const source = deteksiSource(url);
    if (!source) {
      gagal.push({ url, alasan: "Hanya tautan YouTube, TikTok, atau X yang dikenali." });
      continue;
    }
    try {
      const meta = await metadata(url, source);
      const it = rapikanKorpusItem({ url, source, ...meta });
      if (it.error) {
        gagal.push({ url, alasan: it.error });
        continue;
      }
      created.push({ id: newKorpusId(), ...it, createdAt: Date.now() + created.length });
    } catch (e) {
      const alasan =
        e?.name === "TimeoutError" || e?.name === "AbortError" ? "Platform tidak merespons." : e?.message || "Gagal mengambil metadata.";
      gagal.push({ url, alasan });
    }
  }

  if (!created.length) {
    return NextResponse.json({ error: "Tidak ada tautan yang berhasil diambil.", gagal }, { status: 400 });
  }
  await addKorpus(id, created);
  return NextResponse.json({ created, gagal }, { status: 201 });
}
