import { NextResponse } from "next/server";
import { addActivity, deleteShare, getEditKey, getShareById, getShareByIdEither, setShareRevoked } from "@/lib/db.js";
import { sameKey } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { hashToken, newActivityId } from "@/lib/ids.js";
import { labelPeran } from "@/lib/kolab.js";

/** Info publik sebuah token akses (dipakai halaman untuk menentukan peran). Token disimpan sebagai hash. */
export async function GET(_req, { params }) {
  const { id } = await params;
  const share = await getShareById(hashToken(id));
  if (!share) return fail("Link akses tidak ditemukan.", 404);
  const expired = share.expiresAt != null && share.expiresAt <= Date.now();
  return NextResponse.json({
    projectId: share.projectId,
    role: share.role,
    label: share.label ?? "",
    revoked: share.revoked,
    expiresAt: share.expiresAt,
    expired,
  });
}

async function ownerShare(req, id) {
  // id boleh token mentah dari link atau hash dari daftar milik pemilik
  const share = await getShareByIdEither(id);
  if (!share) return { error: fail("Link akses tidak ditemukan.", 404) };
  const body = await readJson(req);
  const real = await getEditKey(share.projectId);
  if (!real || !sameKey(real, body?.editKey)) {
    return { error: fail("Hanya pemilik proyek yang bisa mengelola akses.", 403) };
  }
  return { share, body };
}

export async function PATCH(req, { params }) {
  const { id } = await params;
  const { error, share, body } = await ownerShare(req, id);
  if (error) return error;
  if (typeof body?.revoked !== "boolean") return fail("Nilai cabut tidak valid.");
  await setShareRevoked(share.token, body.revoked);
  await addActivity(share.projectId, {
    id: newActivityId(),
    role: "pemilik",
    name: "",
    aksi: `${body.revoked ? "mencabut" : "mengaktifkan kembali"} akses ${labelPeran(share.role)} ${share.label ?? ""}`.trim(),
  });
  return NextResponse.json({ ok: true, revoked: body.revoked });
}

export async function DELETE(req, { params }) {
  const { id } = await params;
  const { error, share } = await ownerShare(req, id);
  if (error) return error;
  await deleteShare(share.token);
  await addActivity(share.projectId, {
    id: newActivityId(),
    role: "pemilik",
    name: "",
    aksi: `menghapus link akses ${labelPeran(share.role)} ${share.label ?? ""}`.trim(),
  });
  return NextResponse.json({ ok: true });
}
