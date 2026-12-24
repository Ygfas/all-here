import { NextResponse } from "next/server";
import { addRevisions, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { newRevisionId } from "@/lib/ids.js";
import { CHAPTERS } from "@/lib/skripsi.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa menambah catatan bimbingan.", 403);
  }

  const chapter = body?.chapter;
  if (typeof chapter !== "string" || !Object.hasOwn(CHAPTERS, chapter)) return fail("Bab tidak dikenal.");

  const raw = Array.isArray(body?.notes) ? body.notes : null;
  if (!raw || raw.length === 0 || raw.length > 30) return fail("Kirim 1–30 catatan sekaligus.");

  const revisions = [];
  for (const r of raw) {
    const note = clean(r, 1, 500);
    if (!note) return fail("Setiap catatan wajib diisi (maksimal 500 karakter).");
    revisions.push({ id: newRevisionId(), chapter, note });
  }

  await addRevisions(id, revisions);
  return NextResponse.json(
    { revisions: revisions.map((r) => ({ ...r, done: false })) },
    { status: 201 },
  );
}
