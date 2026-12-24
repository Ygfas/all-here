import { NextResponse } from "next/server";
import { addActivity, addShare, getEditKey, listShares, projectExists } from "@/lib/db.js";
import { peranKunci, sameKey } from "@/lib/auth.js";
import { clean, fail, readJson } from "@/lib/http.js";
import { hashToken, newActivityId, newShareToken } from "@/lib/ids.js";
import { labelPeran, masaValid, roleValid } from "@/lib/kolab.js";

const MAKS_SHARE = 20;
const HARI = 86400000;

async function isOwner(projectId, editKey) {
  const real = await getEditKey(projectId);
  return Boolean(real && sameKey(real, editKey));
}

export async function GET(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const editKey = req.nextUrl.searchParams.get("editKey");
  if (!(await isOwner(id, editKey))) {
    return fail("Hanya pemilik proyek yang bisa mengelola akses.", 403);
  }
  return NextResponse.json({ shares: await listShares(id) });
}

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await isOwner(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa membuat link akses.", 403);
  }
  const role = body?.role;
  if (!roleValid(role)) return fail("Peran akses tidak dikenal (pilih pembimbing atau kolaborator).");
  const { ok: masaOk, hari } = masaValid(body?.masaHari);
  if (!masaOk) return fail("Masa berlaku link tidak valid (0, 7, 30, atau 90 hari).");
  const label = clean(body?.label, 0, 60) || (role === "dosen" ? "Pembimbing" : "Kolaborator");
  const ada = await listShares(id);
  if (ada.length >= MAKS_SHARE) return fail(`Maksimal ${MAKS_SHARE} link akses per proyek.`);

  const token = newShareToken();
  const expiresAt = hari ? Date.now() + hari * HARI : null;
  await addShare(id, { token: hashToken(token), role, label, expiresAt });
  const peran = await peranKunci(id, body?.editKey);
  await addActivity(id, {
    id: newActivityId(),
    role: peran?.role ?? "pemilik",
    name: peran?.label ?? "",
    aksi: `membuat link akses ${labelPeran(role)} untuk ${label}${hari ? ` (${hari} hari)` : ""}`,
  });
  return NextResponse.json({ token, role, label, expiresAt }, { status: 201 });
}
