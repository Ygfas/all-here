import { NextResponse } from "next/server";
import { addOutlineItem, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { newOutlineId } from "@/lib/ids.js";
import { itemOutlineValid } from "@/lib/alur.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menambah subbab.", 403);
  }
  const chapter = typeof body?.chapter === "string" ? body.chapter : "";
  const title = clean(body?.title, 1, 120);
  if (!itemOutlineValid(chapter, title)) {
    return fail("Bab atau judul subbab tidak valid (judul maksimal 120 karakter).");
  }
  const item = { id: newOutlineId(), chapter, title };
  await addOutlineItem(id, item);
  return NextResponse.json(item, { status: 201 });
}
