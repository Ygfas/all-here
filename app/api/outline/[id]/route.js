import { NextResponse } from "next/server";
import { deleteOutlineItem, getOutlineItem, setOutlineDone } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";

async function akses(req, id) {
  const row = await getOutlineItem(id);
  if (!row) return { error: fail("Subbab tidak ditemukan.", 404) };
  const body = await readJson(req);
  if (!(await canEdit(row.project_id, body?.editKey))) {
    return { error: fail("Hanya pemilik atau kolaborator yang bisa mengubah subbab.", 403) };
  }
  return { row, body };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, body } = await akses(req, id);
  if (error) return error;
  if (typeof body?.done !== "boolean") return fail("Nilai selesai tidak valid.");
  await setOutlineDone(id, body.done);
  return NextResponse.json({ ok: true, done: body.done });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error } = await akses(req, id);
  if (error) return error;
  await deleteOutlineItem(id);
  return NextResponse.json({ ok: true });
}
