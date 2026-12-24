import { NextResponse } from "next/server";
import { fail } from "@/lib/http.js";
import { crossrefKeReferensi, parseDoi } from "@/lib/doi.js";

export async function GET(req) {
  const doi = parseDoi(new URL(req.url).searchParams.get("doi"));
  if (!doi) return fail("Format DOI tidak dikenal (mis. 10.1000/xyz).");
  try {
    const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) return fail("DOI tidak ditemukan di CrossRef.", 404);
    if (!res.ok) return fail("CrossRef sedang tidak bisa dihubungi.", 502);
    const data = await res.json().catch(() => null);
    const referensi = crossrefKeReferensi(data?.message);
    if (!referensi) return fail("Metadata DOI tidak lengkap (penulis/judul/tahun).", 422);
    return NextResponse.json({ referensi });
  } catch {
    return fail("Tidak bisa menghubungi CrossRef.", 502);
  }
}
