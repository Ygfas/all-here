import { NextResponse } from "next/server";
import { addActivity, deleteComment, getComment, setCommentResolved } from "@/lib/db.js";
import { peranKunci } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newActivityId } from "@/lib/ids.js";

async function akses(req, id) {
  const row = await getComment(id);
  if (!row) return { error: fail("Komentar tidak ditemukan.", 404) };
  const body = await readJson(req);
  const kunci = body?.editKey ?? body?.shareToken;
  const peran = await peranKunci(row.project_id, kunci);
  if (!peran) return { error: fail("Tidak punya akses ke komentar ini.", 403) };
  return { row, body, peran };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, row, body, peran } = await akses(req, id);
  if (error) return error;
  if (typeof body?.resolved !== "boolean") return fail("Nilai selesai tidak valid.");
  await setCommentResolved(id, body.resolved);
  await addActivity(row.project_id, {
    id: newActivityId(),
    role: peran.role,
    name: peran.label,
    aksi: body.resolved ? "menandai komentar selesai" : "membuka kembali komentar",
  });
  return NextResponse.json({ ok: true, resolved: body.resolved });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error, row, peran } = await akses(req, id);
  if (error) return error;
  if (peran.role === "dosen") {
    return fail("Hanya pemilik atau kolaborator yang bisa menghapus komentar.", 403);
  }
  await deleteComment(id);
  await addActivity(row.project_id, {
    id: newActivityId(),
    role: peran.role,
    name: peran.label,
    aksi: "menghapus komentar",
  });
  return NextResponse.json({ ok: true });
}
