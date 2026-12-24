import { NextResponse } from "next/server";
import { addPertemuan, addRevisions, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newPertemuanId, newRevisionId } from "@/lib/ids.js";
import { barisTindakLanjut, rapikanPertemuan } from "@/lib/pertemuan.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa mencatat pertemuan.", 403);
  }
  const clean = rapikanPertemuan(body);
  if (clean.error) return fail(clean.error);
  const pertemuan = { id: newPertemuanId(), ...clean, createdAt: Date.now() };
  await addPertemuan(id, pertemuan);
  const baris = barisTindakLanjut(clean.tindakLanjut ?? "");
  if (baris.length) {
    await addRevisions(
      id,
      baris.map((note) => ({ id: newRevisionId(), chapter: "umum", note })),
    );
  }
  return NextResponse.json({ pertemuan, revisi: baris.length }, { status: 201 });
}
