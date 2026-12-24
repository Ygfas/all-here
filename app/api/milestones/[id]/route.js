import { NextResponse } from "next/server";
import { deleteMilestone, getMilestoneProject, updateMilestoneDone } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";

async function ownedMilestone(req, id) {
  const projectId = await getMilestoneProject(id);
  if (!projectId) return { error: fail("Milestone tidak ditemukan.", 404) };
  const body = await readJson(req);
  if (!(await canEdit(projectId, body?.editKey))) {
    return { error: fail("Hanya pemilik proyek yang bisa mengubah milestone.", 403) };
  }
  return { body };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, body } = await ownedMilestone(req, id);
  if (error) return error;
  if (typeof body?.done !== "boolean") return fail("Field done harus true atau false.");
  await updateMilestoneDone(id, body.done);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error } = await ownedMilestone(req, id);
  if (error) return error;
  await deleteMilestone(id);
  return NextResponse.json({ ok: true });
}
