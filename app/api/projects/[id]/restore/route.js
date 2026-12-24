import { NextResponse } from "next/server";
import { addActivity, projectExists, restoreProject } from "@/lib/db.js";
import { canEdit, peranKunci } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { rapikanBackup } from "@/lib/backup.js";
import { siapkanDataRestore } from "@/lib/pemulihan.js";
import { simpanVersi } from "@/lib/versi.js";
import { newActivityId } from "@/lib/ids.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa memulihkan cadangan.", 403);
  }
  const backup = body?.backup;
  if (backup && backup.projectId && backup.projectId !== id) {
    return fail("File cadangan berasal dari proyek lain.", 400);
  }
  const { error, data } = rapikanBackup(backup);
  if (error) return fail(error);

  const peran = await peranKunci(id, body?.editKey);
  // Simpan dulu kondisi sekarang supaya pemulihan bisa dibatalkan.
  await simpanVersi(id, { label: "Otomatis sebelum pulihkan cadangan", catat: false });
  const counts = await restoreProject(id, siapkanDataRestore(data));
  await addActivity(id, {
    id: newActivityId(),
    role: peran?.role ?? "pemilik",
    name: peran?.label ?? "",
    aksi: "memulihkan cadangan",
  });
  return NextResponse.json({ ok: true, ...counts });
}
