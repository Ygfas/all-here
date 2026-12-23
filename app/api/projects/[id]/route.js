import { NextResponse } from "next/server";
import { getProject, updateProjectTitle } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";

export async function GET(_req, { params }) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) return fail("Proyek tidak ditemukan.", 404);
  return NextResponse.json(project);
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const body = await readJson(req);
  const title = clean(body?.title, 1, 120);
  if (!title) return fail("Nama proyek wajib diisi (maksimal 120 karakter).");
  if (!(await canEdit(id, body?.editKey))) return fail("Hanya pemilik proyek yang bisa mengubah.", 403);
  await updateProjectTitle(id, title);
  return NextResponse.json({ ok: true, title });
}
