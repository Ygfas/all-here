import { NextResponse } from "next/server";
import { projectExists, upsertNaskah } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { rapikanNaskah } from "@/lib/naskah.js";

export async function PUT(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menyimpan naskah.", 403);
  }
  const clean = rapikanNaskah(body);
  if (clean.error) return fail(clean.error);
  await upsertNaskah(id, clean);
  return NextResponse.json({ ok: true });
}
