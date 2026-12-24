import { NextResponse } from "next/server";
import { addQuote, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail, readJson } from "@/lib/http.js";
import { newQuoteId } from "@/lib/ids.js";
import { validasiKutipan } from "@/lib/kutipan.js";

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);
  const body = await readJson(req);
  if (!(await canEdit(id, body?.editKey))) {
    return fail("Hanya pemilik proyek yang bisa menyimpan kutipan.", 403);
  }
  const { error, kutipan } = validasiKutipan(body);
  if (error) return fail(error);
  const quote = { id: newQuoteId(), ...kutipan };
  await addQuote(id, quote);
  return NextResponse.json(quote, { status: 201 });
}
