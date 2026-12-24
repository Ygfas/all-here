import { NextResponse } from "next/server";
import { addAdminItem, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { newAdminId } from "@/lib/ids.js";
import { cekUrl } from "@/lib/skripsi.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menambah syarat sidang.", 403);
  }
  const title = clean(body?.title, 1, 120);
  if (!title) return fail("Nama syarat wajib diisi (maksimal 120 karakter).");
  let url = null;
  if (typeof body?.url === "string" && body.url.trim()) {
    const link = cekUrl(body.url);
    if (!link.ok) return fail("Tautan harus diawali http:// atau https://.");
    url = link.url;
  }
  const item = { id: newAdminId(), title, url };
  await addAdminItem(id, item);
  return NextResponse.json(item, { status: 201 });
}
