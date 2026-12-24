import { NextResponse } from "next/server";
import { addActivity, getSnapshot, restoreProject } from "@/lib/db.js";
import { canEdit, peranKunci } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { rapikanBackup } from "@/lib/backup.js";
import { siapkanDataRestore } from "@/lib/pemulihan.js";
import { simpanVersi } from "@/lib/versi.js";
import { newActivityId } from "@/lib/ids.js";

export async function POST(req, { params }) {
  const { id } = await params;
  const snap = await getSnapshot(id);
  if (!snap) return fail("Versi tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(snap.projectId, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa memulihkan versi.", 403);
  }
  const { error, data } = rapikanBackup(snap.data);
  if (error) return fail(error);

  const peran = await peranKunci(snap.projectId, body?.editKey);
  await simpanVersi(snap.projectId, {
    label: "Otomatis sebelum pulihkan versi",
    role: peran?.role ?? "pemilik",
    name: peran?.label ?? "",
    catat: false,
  });
  const counts = await restoreProject(snap.projectId, siapkanDataRestore(data));
  await addActivity(snap.projectId, {
    id: newActivityId(),
    role: peran?.role ?? "pemilik",
    name: peran?.label ?? "",
    aksi: `memulihkan versi “${snap.label}”`,
  });
  return NextResponse.json({ ok: true, ...counts });
}
