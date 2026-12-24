import { NextResponse } from "next/server";
import { deletePertemuan, getPertemuanItem, updatePertemuan } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { rapikanPertemuan } from "@/lib/pertemuan.js";

export async function PATCH(req, { params }) {
  const { id } = await params;
  const item = await getPertemuanItem(id);
  if (!item) return fail("Pertemuan tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(item.projectId, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa mengubah pertemuan.", 403);
  }
  const clean = rapikanPertemuan(body);
  if (clean.error) return fail(clean.error);
  await updatePertemuan(id, clean);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const item = await getPertemuanItem(id);
  if (!item) return fail("Pertemuan tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(item.projectId, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menghapus pertemuan.", 403);
  }
  await deletePertemuan(id);
  return NextResponse.json({ ok: true });
}
