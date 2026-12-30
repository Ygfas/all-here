import { NextResponse } from "next/server";
import { cariReferensi } from "@/lib/referensi.js";
import { fail } from "@/lib/http.js";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const q = String(searchParams.get("q") ?? "").trim();
  if (q.length < 2 || q.length > 120) return fail("Kata kunci 2–120 karakter.");
  const limit = Math.max(1, Math.min(10, Number(searchParams.get("limit")) || 6));
  const data = await cariReferensi(q, { limit });
  if (data.error) return fail(data.error, 502);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
