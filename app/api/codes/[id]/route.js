import { NextResponse } from "next/server";
import { deleteCodeItem, getCodeItem, updateCodeItem } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { rapikanKode } from "@/lib/koding.js";

export async function PATCH(req, { params }) {
  const { id } = await params;
  const item = await getCodeItem(id);
  if (!item) return fail("Item koding tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(item.projectId, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa mengubah koding.", 403);
  }
  const clean = rapikanKode(body);
  if (clean.error) return fail(clean.error);
  await updateCodeItem(id, clean);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const item = await getCodeItem(id);
  if (!item) return fail("Item koding tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(item.projectId, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menghapus koding.", 403);
  }
  await deleteCodeItem(id);
  return NextResponse.json({ ok: true });
}
