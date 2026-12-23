import { NextResponse } from "next/server";
import { getProjectChunks, projectExists } from "@/lib/db.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { embedQuery } from "@/lib/embed.js";
import { topK } from "@/lib/retrieval.js";
import { synthesize } from "@/lib/llm.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);

  const body = await readJson(req);
  const question = clean(body?.question, 3, 500);
  if (!question) return fail("Pertanyaan harus 3–500 karakter.");

  const chunks = await getProjectChunks(id);
  if (!chunks.length) return fail("Belum ada dokumen di proyek ini. Unggah PDF dulu.");

  let vec;
  try {
    vec = await embedQuery(question);
  } catch (e) {
    console.error("embed query gagal:", e);
    return fail("Gagal memproses pertanyaan. Coba lagi.", 500);
  }

  const top = topK(vec, chunks, 5);
  const citations = top.slice(0, 3).map((c, i) => ({
    n: i + 1,
    documentId: c.documentId,
    title: c.title,
    page: c.page,
    snippet: c.text.slice(0, 300),
    score: Number(c.score.toFixed(3)),
  }));

  let answer = null;
  const llm = await synthesize(
    question,
    top.map((c) => c.text.slice(0, 400)),
  );
  if (llm) {
    const used = [...new Set(llm.used)].filter((n) => n >= 1 && n <= citations.length);
    if (used.length) answer = `${llm.answer}\n\nSumber: ${used.map((n) => `[${n}]`).join(" ")}`;
  }
  if (!answer) {
    answer =
      "Kutipan paling relevan dari dokumenmu:\n\n" +
      citations
        .slice(0, 2)
        .map((c, i) => `[${i + 1}] ${c.snippet}`)
        .join("\n\n");
  }

  return NextResponse.json({ mode: "docs", answer, citations });
}
