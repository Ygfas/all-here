import { NextResponse } from "next/server";
import { deleteDocument, getDocumentProject } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";

export async function DELETE(req, { params }) {
  const { id, docId } = await params;
  const body = await readJson(req);
  const projectId = await getDocumentProject(docId);
  if (!projectId || projectId !== id) return fail("Dokumen tidak ditemukan.", 404);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa menghapus dokumen.", 403);
  }
  await deleteDocument(docId);
  return NextResponse.json({ ok: true });
}
