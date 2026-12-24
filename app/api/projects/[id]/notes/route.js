import { NextResponse } from "next/server";
import { addNote, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { newNoteId } from "@/lib/ids.js";

const MAKS_BODY = 20000;

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa menambah catatan.", 403);
  }
  const title = clean(body?.title, 1, 120);
  if (!title) return fail("Judul catatan wajib diisi (maksimal 120 karakter).");
  const isi = typeof body?.body === "string" ? body.body : "";
  if (isi.length > MAKS_BODY) return fail("Isi catatan maksimal 20.000 karakter.");
  const note = { id: newNoteId(), title, body: isi };
  await addNote(id, note);
  return NextResponse.json(note, { status: 201 });
}
