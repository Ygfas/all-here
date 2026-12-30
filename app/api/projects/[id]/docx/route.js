import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail } from "@/lib/http.js";
import { pecahBabDocx } from "@/lib/docx.js";

const MAKS_BYTES = 5 * 1024 * 1024;
const MAKS_TEKS = 900000;

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const form = await req.formData().catch(() => null);
  if (!form) return fail("Permintaan tidak valid.");
  const editKey = form.get("editKey");
  if (!(await canEdit(id, editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa mengimpor Word.", 403);
  }
  const file = form.get("file");
  if (!file || typeof file === "string") return fail("Pilih file Word (.docx).");
  if (!/\.docx$/i.test(String(file.name ?? ""))) {
    return fail("Hanya file .docx yang didukung. Simpan dulu file .doc sebagai .docx di Word.");
  }
  if (file.size > MAKS_BYTES) return fail("File .docx maksimal 5 MB.");

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { value } = await mammoth.extractRawText({ buffer });
    const teks = String(value ?? "")
      .replace(/\u0000/g, "")
      .trim();
    if (teks.length < 20) return fail("Teks di file .docx kosong atau terlalu pendek.");
    if (teks.length > MAKS_TEKS) return fail("Naskah terlalu panjang untuk diimpor sekaligus (maks ±900.000 karakter).");
    return NextResponse.json({ teks, ...pecahBabDocx(teks) });
  } catch {
    return fail("File .docx tidak bisa dibaca.");
  }
}
