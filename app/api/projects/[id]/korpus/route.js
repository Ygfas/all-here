import { NextResponse } from "next/server";
import { addKorpus, countKorpus, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newKorpusId } from "@/lib/ids.js";
import { rapikanKorpusItem } from "@/lib/tautan.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menambah korpus.", 403);
  }
  const raw = body?.items;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) return fail("Kirim 1–20 item korpus.");
  const items = [];
  for (const r of raw) {
    const it = rapikanKorpusItem(r);
    if (it.error) return fail(it.error);
    items.push(it);
  }
  if ((await countKorpus(id)) + items.length > 200) return fail("Korpus proyek maksimal 200 item.");
  const created = items.map((it, i) => ({ id: newKorpusId(), ...it, createdAt: Date.now() + i }));
  await addKorpus(id, created);
  return NextResponse.json({ created }, { status: 201 });
}
