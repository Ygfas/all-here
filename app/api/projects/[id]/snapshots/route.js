import { NextResponse } from "next/server";
import { listSnapshots, projectExists } from "@/lib/db.js";
import { canEdit, peranKunci } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { simpanVersi } from "@/lib/versi.js";

export async function GET(_req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  return NextResponse.json({ snapshots: await listSnapshots(id) });
}

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik atau kolaborator yang bisa menyimpan versi.", 403);
  }
  const label = clean(body?.label, 0, 80) || "Versi manual";
  const peran = await peranKunci(id, body?.editKey);
  const snapId = await simpanVersi(id, {
    label,
    role: peran?.role ?? "pemilik",
    name: peran?.label ?? "",
    catat: true,
  });
  if (!snapId) return fail("Proyek tidak ditemukan.", 404);
  return NextResponse.json({ id: snapId, label }, { status: 201 });
}
