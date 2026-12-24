import { NextResponse } from "next/server";
import { addKorpus, countKorpus, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newKorpusId } from "@/lib/ids.js";
import { deteksiSource, rapikanKorpusItem } from "@/lib/tautan.js";
import { cariKonteksWatch, parseKomentar } from "@/lib/komentar.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

async function ambilTeks(url, headers = {}) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "id-ID,id;q=0.9,en;q=0.8", ...headers },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`YouTube membalas ${res.status}.`);
  return res.text();
}

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa mengambil komentar.", 403);
  }
  const url = String(body?.url ?? "").trim();
  if (deteksiSource(url) !== "youtube") return fail("Ambil komentar otomatis hanya untuk tautan YouTube.");
  const maks = Math.min(100, Math.max(1, Number(body?.maks) || 50));
  const sisaKuota = 200 - (await countKorpus(id));
  if (sisaKuota <= 0) return fail("Kuota korpus proyek (200 item) sudah penuh.");

  try {
    const html = await ambilTeks(`https://www.youtube.com/watch?v=${encodeURIComponent(new URL(url).searchParams.get("v") || url.split("/").pop())}&hl=id`);
    const ctx = cariKonteksWatch(html);
    if (!ctx.apiKey || !ctx.clientVersion || !ctx.token) {
      return fail("Komentar video ini tidak bisa dibaca (dinonaktifkan atau format YouTube berubah).", 400);
    }
    const headers = {
      "Content-Type": "application/json",
      "X-Youtube-Client-Name": "1",
      "X-Youtube-Client-Version": ctx.clientVersion,
      Origin: "https://www.youtube.com",
      Referer: url,
    };
    if (ctx.visitorData) headers["X-Goog-Visitor-Id"] = ctx.visitorData;

    const komentar = [];
    const dilihat = new Set();
    let token = ctx.token;
    let pakai = 50;
    for (let halaman = 0; halaman < 10 && token && komentar.length < maks; halaman++) {
      const res = await fetch(`https://www.youtube.com/youtubei/v1/next?key=${encodeURIComponent(ctx.apiKey)}&prettyPrint=false`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          context: { client: { clientName: "WEB", clientVersion: ctx.clientVersion, hl: "id", gl: "ID" } },
          continuation: token,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) break;
      const data = await res.json();
      const { items, lanjutan } = parseKomentar(data);
      for (const c of items) {
        if (dilihat.has(c.id) || komentar.length >= maks) continue;
        dilihat.add(c.id);
        komentar.push(c);
      }
      if (!lanjutan || lanjutan === token) break;
      // token lanjutan terakhir dari halaman sebelumnya; hentikan bila tidak berubah
      pakai = lanjutan;
      token = lanjutan;
      if (pakai === token && halaman > 0 && !items.length) break;
      if (komentar.length >= maks) break;
      if (sisaKuota <= komentar.length) break;
    }

    if (!komentar.length) return fail("Tidak ada komentar yang bisa diambil (mungkin komentar dinonaktifkan).", 400);
    const judulDasar = ctx.title || "Video YouTube";
    const items = [];
    for (const c of komentar.slice(0, Math.min(maks, sisaKuota))) {
      const it = rapikanKorpusItem({
        url,
        source: "youtube",
        author: c.author,
        title: `Komentar: ${judulDasar}`.slice(0, 200),
        body: c.text,
      });
      if (!it.error) items.push({ id: newKorpusId(), ...it, createdAt: Date.now() + items.length });
    }
    if (!items.length) return fail("Komentar tidak valid untuk disimpan.", 400);
    await addKorpus(id, items);
    return NextResponse.json({ created: items.length, videoTitle: judulDasar }, { status: 201 });
  } catch (e) {
    const pesan = e?.name === "TimeoutError" || e?.name === "AbortError" ? "YouTube tidak merespons." : "Gagal mengambil komentar dari YouTube.";
    return fail(pesan, 502);
  }
}
