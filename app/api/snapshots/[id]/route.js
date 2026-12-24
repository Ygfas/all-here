import { NextResponse } from "next/server";
import { addActivity, deleteSnapshot, getSnapshot } from "@/lib/db.js";
import { canEdit, peranKunci } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newActivityId } from "@/lib/ids.js";

export async function DELETE(req, { params }) {
  const { id } = await params;
  const snap = await getSnapshot(id);
  if (!snap) return fail("Versi tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(snap.projectId, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menghapus versi.", 403);
  }
  const peran = await peranKunci(snap.projectId, body?.editKey);
  await deleteSnapshot(id);
  await addActivity(snap.projectId, {
    id: newActivityId(),
    role: peran?.role ?? "pemilik",
    name: peran?.label ?? "",
    aksi: `menghapus versi “${snap.label}”`,
  });
  return NextResponse.json({ ok: true });
}
