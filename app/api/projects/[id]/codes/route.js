import { NextResponse } from "next/server";
import { addCodes, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newCodeId } from "@/lib/ids.js";
import { rapikanKode } from "@/lib/koding.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menambah kode.", 403);
  }
  const raw = body?.items;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) return fail("Kirim 1–20 item koding.");
  const items = [];
  for (const r of raw) {
    const it = rapikanKode(r);
    if (it.error) return fail(it.error);
    items.push({ id: newCodeId(), ...it, createdAt: Date.now() });
  }
  await addCodes(id, items);
  return NextResponse.json({ created: items }, { status: 201 });
}
