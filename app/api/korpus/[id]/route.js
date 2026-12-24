import { NextResponse } from "next/server";
import { deleteKorpus, getKorpusItem, updateKorpus } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";

export async function PATCH(req, { params }) {
  const { id } = await params;
  const item = await getKorpusItem(id);
  if (!item) return fail("Item korpus tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(item.projectId, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa mengubah korpus.", 403);
  }
  const next = { author: item.author, title: item.title, body: item.body };
  if (body?.body !== undefined) {
    if (typeof body.body !== "string") return fail("Teks korpus harus berupa string.");
    const b = body.body.trim();
    if (b.length > 20000) return fail("Teks korpus maksimal 20.000 karakter.");
    next.body = b;
  }
  if (body?.title !== undefined) {
    if (body.title != null && typeof body.title !== "string") return fail("Judul tidak valid.");
    const t = (body.title ?? "").trim();
    if (t.length > 200) return fail("Judul maksimal 200 karakter.");
    next.title = t || null;
  }
  if (body?.author !== undefined) {
    if (body.author != null && typeof body.author !== "string") return fail("Penulis tidak valid.");
    const a = (body.author ?? "").trim();
    if (a.length > 120) return fail("Penulis maksimal 120 karakter.");
    next.author = a || null;
  }
  await updateKorpus(id, next);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const item = await getKorpusItem(id);
  if (!item) return fail("Item korpus tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(item.projectId, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menghapus korpus.", 403);
  }
  await deleteKorpus(id);
  return NextResponse.json({ ok: true });
}
