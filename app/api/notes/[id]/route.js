import { NextResponse } from "next/server";
import { deleteNote, getNote, updateNote } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";

const MAKS_BODY = 20000;

async function ownedNote(req, id) {
  const note = await getNote(id);
  if (!note) return { error: fail("Catatan tidak ditemukan.", 404) };
  const body = await readJson(req);
  if (!(await canEdit(note.project_id, body?.editKey))) {
    return { error: fail("Hanya pemilik proyek yang bisa mengubah catatan.", 403) };
  }
  return { note, body };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, note, body } = await ownedNote(req, id);
  if (error) return error;
  const title = clean(body?.title, 1, 120);
  if (!title) return fail("Judul catatan wajib diisi (maksimal 120 karakter).");
  const isi = typeof body?.body === "string" ? body.body : note.body;
  if (isi.length > MAKS_BODY) return fail("Isi catatan maksimal 20.000 karakter.");
  await updateNote(id, { title, body: isi });
  return NextResponse.json({ ok: true, title, body: isi });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error } = await ownedNote(req, id);
  if (error) return error;
  await deleteNote(id);
  return NextResponse.json({ ok: true });
}
