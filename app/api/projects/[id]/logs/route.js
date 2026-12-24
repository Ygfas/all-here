import { NextResponse } from "next/server";
import { projectExists, upsertLog } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { hariWIB } from "@/lib/log.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa mencatat log menulis.", 403);
  }
  const words = Number(body?.words);
  if (!Number.isInteger(words) || words < 0 || words > 100000) {
    return fail("Jumlah kata harus bilangan bulat 0–100000.");
  }
  const minutes = Number(body?.minutes ?? 0);
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) {
    return fail("Menit harus bilangan bulat 0–1440.");
  }
  const day = hariWIB(Date.now());
  await upsertLog(id, day, words, minutes);
  return NextResponse.json({ ok: true, day, words, minutes });
}
