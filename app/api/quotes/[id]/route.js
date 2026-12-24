import { NextResponse } from "next/server";
import { deleteQuote, getQuoteProject, updateQuoteChapter } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { CHAPTERS } from "@/lib/skripsi.js";

export async function PATCH(req, { params }) {
  const { id } = await params;
  const projectId = await getQuoteProject(id);
  if (!projectId) return fail("Kutipan tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(projectId, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa mengubah kutipan.", 403);
  }
  if (typeof body?.chapter !== "string" || !Object.hasOwn(CHAPTERS, body.chapter)) {
    return fail("Bab tidak dikenal.");
  }
  await updateQuoteChapter(id, body.chapter);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const projectId = await getQuoteProject(id);
  if (!projectId) return fail("Kutipan tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(projectId, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa menghapus kutipan.", 403);
  }
  await deleteQuote(id);
  return NextResponse.json({ ok: true });
}
