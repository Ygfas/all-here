import { NextResponse } from "next/server";
import { deleteDocument, getDocument, updateDocument } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { KINDS, STATUSES, cekUrl } from "@/lib/skripsi.js";

export async function PATCH(req, { params }) {
  const { id, docId } = await params;
  const body = await readJson(req);
  const doc = await getDocument(docId);
  if (!doc || doc.project_id !== id) return fail("Dokumen tidak ditemukan.", 404);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa mengubah dokumen.", 403);
  }

  const kind = body?.kind ?? doc.kind;
  const status = body?.status ?? doc.status;
  if (typeof kind !== "string" || !Object.hasOwn(KINDS, kind)) return fail("Jenis berkas tidak dikenal.");
  if (typeof status !== "string" || !Object.hasOwn(STATUSES, status)) return fail("Status berkas tidak dikenal.");

  let url = doc.url;
  if (body && Object.hasOwn(body, "url")) {
    const link = cekUrl(body.url);
    if (!link.ok) return fail("Tautan harus diawali http:// atau https:// (maksimal 500 karakter).");
    url = link.url;
  }

  await updateDocument(docId, { kind, status, url });
  return NextResponse.json({ ok: true, kind, status, url });
}

export async function DELETE(req, { params }) {
  const { id, docId } = await params;
  const body = await readJson(req);
  const doc = await getDocument(docId);
  if (!doc || doc.project_id !== id) return fail("Dokumen tidak ditemukan.", 404);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa menghapus dokumen.", 403);
  }
  await deleteDocument(docId);
  return NextResponse.json({ ok: true });
}
