import { NextResponse } from "next/server";
import { getProjectChunkTexts, projectExists } from "@/lib/db.js";
import { fail } from "@/lib/http.js";
import { pertanyaanSidang } from "@/lib/sidang.js";

// shortcut: pertanyaan dari heuristik teks PDF (pola kalimat + kata kunci), bukan LLM; sambungkan LLM saat LLM_API_KEY tersedia.
export async function GET(_req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const chunks = await getProjectChunkTexts(id);
  if (!chunks.length) return fail("Belum ada dokumen di proyek ini. Unggah PDF dulu.", 400);
  return NextResponse.json({ questions: pertanyaanSidang(chunks) });
}
