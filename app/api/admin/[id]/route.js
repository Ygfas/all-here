import { NextResponse } from "next/server";
import { deleteAdminItem, getAdminItem, setAdminDone } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";

async function akses(req, id) {
  const row = await getAdminItem(id);
  if (!row) return { error: fail("Syarat sidang tidak ditemukan.", 404) };
  const body = await readJson(req);
  if (!(await canEdit(row.project_id, body?.editKey))) {
    return { error: fail("Hanya pemilik atau kolaborator yang bisa mengubah syarat sidang.", 403) };
  }
  return { row, body };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, body } = await akses(req, id);
  if (error) return error;
  if (typeof body?.done !== "boolean") return fail("Nilai selesai tidak valid.");
  await setAdminDone(id, body.done);
  return NextResponse.json({ ok: true, done: body.done });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error } = await akses(req, id);
  if (error) return error;
  await deleteAdminItem(id);
  return NextResponse.json({ ok: true });
}
