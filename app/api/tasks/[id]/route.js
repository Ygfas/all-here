import { NextResponse } from "next/server";
import { deleteTask, getTaskProject, updateTaskDone } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";

async function ownedTask(req, id) {
  const projectId = await getTaskProject(id);
  if (!projectId) return { error: fail("Tugas tidak ditemukan.", 404) };
  const body = await readJson(req);
  if (!(await canEdit(projectId, body?.editKey))) {
    return { error: fail("Hanya pemilik proyek yang bisa mengubah tugas.", 403) };
  }
  return { body };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, body } = await ownedTask(req, id);
  if (error) return error;
  if (typeof body?.done !== "boolean") return fail("Field done harus true atau false.");
  await updateTaskDone(id, body.done);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error } = await ownedTask(req, id);
  if (error) return error;
  await deleteTask(id);
  return NextResponse.json({ ok: true });
}
