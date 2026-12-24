import { NextResponse } from "next/server";
import { deleteRevision, getRevisionProject, updateRevisionDone } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";

async function ownedRevision(req, id) {
  const projectId = await getRevisionProject(id);
  if (!projectId) return { error: fail("Catatan bimbingan tidak ditemukan.", 404) };
  const body = await readJson(req);
  if (!(await canEdit(projectId, body?.editKey))) {
    return { error: fail("Hanya pemilik proyek yang bisa mengubah catatan bimbingan.", 403) };
  }
  return { body };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, body } = await ownedRevision(req, id);
  if (error) return error;
  if (typeof body?.done !== "boolean") return fail("Field done harus true atau false.");
  await updateRevisionDone(id, body.done);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error } = await ownedRevision(req, id);
  if (error) return error;
  await deleteRevision(id);
  return NextResponse.json({ ok: true });
}
