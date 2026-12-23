import { NextResponse } from "next/server";
import { addDocument, deleteDocument, insertChunks, projectExists } from "@/lib/db.js";
import { canEdit } from "@/lib/auth.js";
import { fail } from "@/lib/http.js";
import { extractPdfPages } from "@/lib/pdf.js";
import { chunkPages } from "@/lib/retrieval.js";
import { embedPassages } from "@/lib/embed.js";
import { newChunkId, newDocId } from "@/lib/ids.js";

// shortcut: batas 12 MB di sini; Vercel membatasi body ~4,5 MB sampai upload langsung (presigned) ditambahkan
const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(req, { params }) {
  const { id } = await params;
  if (!(await projectExists(id))) return fail("Proyek tidak ditemukan.", 404);

  let form;
  try {
    form = await req.formData();
  } catch {
    return fail("Kirim file lewat form-data.");
  }

  const rawKey = form.get("editKey");
  if (!(await canEdit(id, typeof rawKey === "string" ? rawKey : ""))) {
    return fail("Hanya pemilik proyek yang bisa mengunggah.", 403);
  }

  const file = form.get("file");
  if (!file || typeof file === "string") return fail("File PDF belum dipilih.");
  if (file.size > MAX_BYTES) return fail("PDF terlalu besar (maksimal 12 MB).");
  const name = String(file.name || "dokumen.pdf");
  if (!/\.pdf$/i.test(name) && file.type !== "application/pdf") return fail("File harus berupa PDF.");

  let pages;
  try {
    pages = await extractPdfPages(Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    if (!/valid|teks|scan|tidak bisa/i.test(e?.message || "")) console.error("extract pdf gagal:", e);
    return fail(e.message || "PDF tidak bisa dibaca.", 422);
  }

  const chunks = chunkPages(pages);
  if (!chunks.length) return fail("Tidak ada teks yang bisa dijadikan potongan.", 422);

  let vectors;
  try {
    vectors = await embedPassages(chunks.map((c) => c.text));
  } catch (e) {
    console.error("embed gagal:", e);
    return fail("Gagal menghitung embedding. Coba lagi.", 500);
  }

  const docId = newDocId();
  const title = name.replace(/\.pdf$/i, "").slice(0, 120) || "Dokumen";
  const rows = chunks.map((c, i) => ({
    id: newChunkId(),
    project_id: id,
    document_id: docId,
    page: c.page,
    text: c.text,
    embedding: vectors[i],
  }));

  try {
    await addDocument({ id: docId, projectId: id, title, pages: pages.length });
    await insertChunks(rows);
  } catch (e) {
    console.error("simpan dokumen gagal:", e);
    await deleteDocument(docId).catch(() => {});
    return fail("Gagal menyimpan dokumen.", 500);
  }

  return NextResponse.json({ id: docId, title, pages: pages.length, chunks: chunks.length }, { status: 201 });
}
