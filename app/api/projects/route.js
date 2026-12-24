import { NextResponse } from "next/server";
import { addAdminItems, addMilestones, addNote, addOutlineItems, addTasks, createProject } from "@/lib/db.js";
import {
  newAdminId,
  newEditKey,
  newMilestoneId,
  newNoteId,
  newOutlineId,
  newProjectId,
  newTaskId,
} from "@/lib/ids.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { idTemplate, templateProyek } from "@/lib/template.js";

export async function POST(req) {
  const body = await readJson(req);
  const title = clean(body?.title, 1, 120);
  if (!title) return fail("Nama proyek wajib diisi (maksimal 120 karakter).");
  const template = idTemplate(body?.template);
  if (template === undefined) return fail("Template tidak dikenal.");

  const id = newProjectId();
  const editKey = newEditKey();
  try {
    await createProject({ id, title, editKey });
    if (template) {
      const t = templateProyek(template);
      await addTasks(
        id,
        t.tasks.map((x) => ({ id: newTaskId(), title: x.title, due_at: x.due_at ?? null })),
      );
      await addMilestones(
        id,
        t.milestones.map((x) => ({ id: newMilestoneId(), title: x.title, due_at: x.due_at })),
      );
      await addOutlineItems(
        id,
        t.outline.map((x) => ({ id: newOutlineId(), chapter: x.chapter, title: x.title, done: false })),
      );
      await addAdminItems(
        id,
        t.admin.map((x) => ({ id: newAdminId(), title: x.title, url: null, done: false })),
      );
      for (const n of t.notes) await addNote(id, { id: newNoteId(), title: n.title, body: n.body });
    }
  } catch (e) {
    console.error("createProject gagal:", e);
    return fail("Gagal menyimpan proyek.", 500);
  }
  return NextResponse.json({ id, editKey, title, template: template ?? null }, { status: 201 });
}
