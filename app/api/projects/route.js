import { NextResponse } from "next/server";
import { createProject } from "@/lib/db.js";
import { newEditKey, newProjectId } from "@/lib/ids.js";
import { clean, fail, readJson } from "@/lib/http.js";

export async function POST(req) {
  const body = await readJson(req);
  const title = clean(body?.title, 1, 120);
  if (!title) return fail("Nama proyek wajib diisi (maksimal 120 karakter).");

  const id = newProjectId();
  const editKey = newEditKey();
  try {
    await createProject({ id, title, editKey });
  } catch (e) {
    console.error("createProject gagal:", e);
    return fail("Gagal menyimpan proyek.", 500);
  }
  return NextResponse.json({ id, editKey, title }, { status: 201 });
}
