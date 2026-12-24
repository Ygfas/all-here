import { NextResponse } from "next/server";
import { projectExists, setChecklistItem } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { itemValid } from "@/lib/checklist.js";

export async function PATCH(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa mengubah checklist.", 403);
  }
  if (!itemValid(body?.kind, body?.idx)) return fail("Butir checklist tidak dikenal.");
  if (typeof body?.done !== "boolean") return fail("Field done harus true atau false.");
  await setChecklistItem(id, body.kind, body.idx, body.done);
  return NextResponse.json({ ok: true });
}
