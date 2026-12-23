import { timingSafeEqual } from "node:crypto";
import { getEditKey } from "./db.js";

export function sameKey(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export async function canEdit(projectId, editKey) {
  if (!editKey) return false;
  const real = await getEditKey(projectId);
  return real ? sameKey(real, editKey) : false;
}
