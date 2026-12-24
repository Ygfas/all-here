import { NextResponse } from "next/server";
import { addActivity, getRevisionProject, setRevisionVerified } from "@/lib/db.js";
import { peranKunci } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newActivityId } from "@/lib/ids.js";

export async function POST(req, { params }) {
  const { id } = await params;
  const projectId = await getRevisionProject(id);
  if (!projectId) return fail("Catatan bimbingan tidak ditemukan.", 404);
  const body = await readJson(req);
  const peran = await peranKunci(projectId, body?.shareToken ?? body?.editKey);
  if (!peran || peran.role !== "dosen") {
    return fail("Hanya pembimbing (link dosen) yang bisa memverifikasi revisi.", 403);
  }
  if (typeof body?.verified !== "boolean") return fail("Nilai verifikasi tidak valid.");
  await setRevisionVerified(id, body.verified, body.verified ? peran.label : null);
  await addActivity(projectId, {
    id: newActivityId(),
    role: peran.role,
    name: peran.label,
    aksi: body.verified ? "memverifikasi revisi" : "membatalkan verifikasi revisi",
  });
  return NextResponse.json({ ok: true, verified: body.verified });
}
