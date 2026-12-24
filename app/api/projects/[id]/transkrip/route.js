import { NextResponse } from "next/server";
import { projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail } from "@/lib/http.js";
import { namaAudioValid, sttAktif, transkripAudio, ukuranAudioValid } from "@/lib/stt.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  let form;
  try {
    form = await req.formData();
  } catch {
    return fail("Kirim audio sebagai form-data (field file).");
  }
  const editKey = form.get("editKey");
  if (!(await canEdit(id, typeof editKey === "string" ? editKey : null))) {
    return fail("Hanya pemilik atau kolaborator yang bisa membuat transkrip.", 403);
  }
  if (!sttAktif()) return fail("STT_API_KEY belum diisi di .env server.", 400);
  const file = form.get("file");
  if (!file || typeof file === "string") return fail("File audio wajib diisi.");
  if (!namaAudioValid(file.name)) return fail("Format audio tidak didukung (mp3, m4a, wav, ogg, webm, mp4, flac, aac, opus).");
  if (!ukuranAudioValid(file.size)) return fail("Ukuran audio harus 1 byte–20 MB.");

  const buffer = await file.arrayBuffer();
  const hasil = await transkripAudio({ nama: file.name, mime: file.type, buffer, bahasa: form.get("bahasa") || "id" });
  if (hasil.error) return fail(hasil.error, hasil.status || 502);
  return NextResponse.json({ teks: hasil.teks, nama: file.name });
}
