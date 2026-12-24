import { NextResponse } from "next/server";
import { getProject, getProjectChunkTexts } from "@/lib/db.js";
import { fail } from "@/lib/http.js";
import { cekKonsistensi } from "@/lib/sitasi.js";

// shortcut: ekstraksi sitasi heuristik dari pola teks PDF ((Penulis, Tahun), Penulis (Tahun)); bukan parser sitasi penuh.
export async function GET(_req, { params }) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) return fail("Proyek tidak ditemukan.", 404);
  const chunks = await getProjectChunkTexts(id);
  if (!chunks.length) return fail("Belum ada dokumen di proyek ini. Unggah PDF dulu.", 400);
  return NextResponse.json(cekKonsistensi(chunks, project.quotes));
}
