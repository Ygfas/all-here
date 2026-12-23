import { NextResponse } from "next/server";

export const fail = (error, status = 400) => NextResponse.json({ error }, { status });

/** String ter-trim yang lolos batas panjang, atau "" jika tidak valid. */
export function clean(v, min, max) {
  if (typeof v !== "string") return "";
  const s = v.trim();
  return s.length >= min && s.length <= max ? s : "";
}

export async function readJson(req) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
