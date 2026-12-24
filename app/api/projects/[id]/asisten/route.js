import { NextResponse } from "next/server";
import { projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { AKSI_ASISTEN, asistenTeks } from "@/lib/llm.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa memakai asisten.", 403);
  }
  const aksi = body?.aksi;
  if (typeof aksi !== "string" || !Object.hasOwn(AKSI_ASISTEN, aksi)) return fail("Aksi asisten tidak dikenal.");
  const teks = typeof body?.teks === "string" ? body.teks.trim() : "";
  if (teks.length < 3 || teks.length > 8000) return fail("Teks untuk asisten 3–8.000 karakter.");
  if (!process.env.LLM_API_KEY) return fail("Asisten LLM belum aktif: isi LLM_API_KEY di .env server.", 400);
  const hasil = await asistenTeks(aksi, teks);
  if (!hasil) return fail("Asisten gagal menjawab (cek LLM_API_KEY / koneksi).", 502);
  return NextResponse.json({ hasil });
}
