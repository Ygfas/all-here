import { NextResponse } from "next/server";
import { addMilestones, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { newMilestoneId } from "@/lib/ids.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa menambah milestone.", 403);
  }

  const raw = Array.isArray(body?.milestones) ? body.milestones : null;
  if (!raw || raw.length === 0 || raw.length > 50) return fail("Kirim 1–50 milestone sekaligus.");

  const milestones = [];
  for (const m of raw) {
    const title = clean(m?.title, 1, 120);
    if (!title) return fail("Nama milestone wajib diisi (maksimal 120 karakter).");
    let due_at = null;
    if (m?.due_at != null) {
      const n = Number(m.due_at);
      if (!Number.isFinite(n)) return fail("Format tanggal milestone tidak dikenal.");
      due_at = n;
    }
    milestones.push({ id: newMilestoneId(), title, due_at });
  }

  await addMilestones(id, milestones);
  return NextResponse.json(
    { milestones: milestones.map((m) => ({ ...m, done: false })) },
    { status: 201 },
  );
}
