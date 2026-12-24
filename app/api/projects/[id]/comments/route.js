import { NextResponse } from "next/server";
import { addActivity, addComment, projectExists } from "@/lib/db.js";
import { peranKunci } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newActivityId, newCommentId } from "@/lib/ids.js";
import { komentarValid, labelTarget, targetValid } from "@/lib/kolab.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  const kunci = body?.editKey ?? body?.shareToken;
  const peran = await peranKunci(id, kunci);
  if (!peran) {
    return fail("Hanya pemilik, kolaborator, atau pembimbing yang bisa menambah komentar.", 403);
  }
  const target = targetValid(body?.target) ? body.target : "umum";
  const isi = komentarValid(body?.body);
  if (!isi) return fail("Komentar wajib diisi (maksimal 2.000 karakter).");
  const idc = newCommentId();
  await addComment(id, {
    id: idc,
    target,
    authorRole: peran.role,
    authorName: peran.label,
    body: isi,
  });
  await addActivity(id, {
    id: newActivityId(),
    role: peran.role,
    name: peran.label,
    aksi: `menambah komentar (${labelTarget(target)})`,
  });
  return NextResponse.json({ id: idc }, { status: 201 });
}
