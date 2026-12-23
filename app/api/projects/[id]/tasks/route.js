import { NextResponse } from "next/server";
import { addTasks, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { newTaskId } from "@/lib/ids.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa menambah tugas.", 403);
  }

  const raw = Array.isArray(body?.tasks) ? body.tasks : null;
  if (!raw || raw.length === 0 || raw.length > 50) return fail("Kirim 1–50 tugas sekaligus.");

  const tasks = [];
  for (const t of raw) {
    const title = clean(t?.title, 1, 200);
    if (!title) return fail("Judul tugas wajib diisi (maksimal 200 karakter).");
    let due_at = null;
    if (t?.due_at != null) {
      const n = Number(t.due_at);
      if (!Number.isFinite(n)) return fail("Format tenggat tidak dikenal.");
      due_at = n;
    }
    tasks.push({ id: newTaskId(), title, due_at });
  }

  await addTasks(id, tasks);
  return NextResponse.json(
    { tasks: tasks.map((t) => ({ ...t, done: false })) },
    { status: 201 },
  );
}
