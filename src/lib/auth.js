import { timingSafeEqual } from "node:crypto";
import { getEditKey, getShare } from "./db.js";
import { hashToken } from "./ids.js";
import { shareAktif } from "./kolab.js";

export function sameKey(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** editKey pemilik ATAU token share berperan 'editor' (aktif) boleh mengubah proyek. */
export async function canEdit(projectId, editKey) {
  if (!editKey) return false;
  const real = await getEditKey(projectId);
  if (real && sameKey(real, editKey)) return true;
  const share = await getShare(projectId, hashToken(editKey));
  return Boolean(share && share.role === "editor" && shareAktif(share));
}

/** Kunci (editKey atau token share) → { role: 'pemilik'|'editor'|'dosen', label } atau null. */
export async function peranKunci(projectId, key) {
  if (!key) return null;
  const real = await getEditKey(projectId);
  if (real && sameKey(real, key)) return { role: "pemilik", label: "" };
  const share = await getShare(projectId, hashToken(key));
  if (!shareAktif(share)) return null;
  return { role: share.role, label: share.label ?? "" };
}
