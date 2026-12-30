import { NextResponse } from "next/server";
import {
  addAdminItems,
  addCodes,
  addMilestones,
  addNote,
  addOutlineItems,
  addPertemuan,
  addQuote,
  addRevisions,
  addTasks,
  createProject,
  upsertNaskah,
} from "@/lib/db.js";
import {
  newAdminId,
  newCodeId,
  newEditKey,
  newMilestoneId,
  newNoteId,
  newOutlineId,
  newPertemuanId,
  newProjectId,
  newQuoteId,
  newRevisionId,
  newTaskId,
} from "@/lib/ids.js";
import { templateProyek } from "@/lib/template.js";

// shortcut: demo creates a real project on each call; add per-IP rate limit before heavy public traffic.
export async function POST() {
  const id = newProjectId();
  const editKey = newEditKey();
  const title = "Skripsi — proyek contoh (demo)";
  try {
    await createProject({ id, title, editKey });
    const t = templateProyek("kuantitatif");
    await addTasks(id, t.tasks.map((x) => ({ id: newTaskId(), title: x.title, due_at: x.due_at ?? null })));
    await addMilestones(id, t.milestones.map((x) => ({ id: newMilestoneId(), title: x.title, due_at: x.due_at })));
    await addOutlineItems(id, t.outline.map((x) => ({ id: newOutlineId(), chapter: x.chapter, title: x.title, done: false })));
    await addAdminItems(id, t.admin.map((x) => ({ id: newAdminId(), title: x.title, url: null, done: false })));
    for (const n of t.notes) await addNote(id, { id: newNoteId(), title: n.title, body: n.body });

    await addQuote(id, {
      id: newQuoteId(),
      text: "Motivasi intrinsik dan dukungan sosial berhubungan dengan hasil belajar mahasiswa.",
      author: "Sugiyono",
      year: 2020,
      title: "Metode Penelitian Kuantitatif, Kualitatif, dan R&D",
      source: "Alfabeta",
      page: "45",
      url: null,
      chapter: "bab2",
    });
    await addQuote(id, {
      id: newQuoteId(),
      text: "Self-regulated learning mediates the relationship between motivation and achievement.",
      author: "Zimmerman",
      year: 2018,
      title: "Self-Regulated Learning and Academic Achievement",
      source: "Educational Psychology Review",
      page: "12",
      url: null,
      chapter: "bab2",
    });

    await upsertNaskah(id, {
      chapter: "bab1",
      body:
        "Pendidikan tinggi menuntut mahasiswa mengelola belajar secara mandiri. Menurut Sugiyono (2020), metode penelitian yang tepat membantu peneliti menjawab rumusan masalah secara sistematis. " +
        "Masalah penelitian ini adalah bagaimana pengaruh jam belajar terhadap nilai mahasiswa.\n\n" +
        "Tulis draf Anda di sini — coba tombol Sisipkan sitasi dan Cek sitasi naskah.",
      target: 300,
    });

    await addCodes(id, [
      { id: newCodeId(), code: "Motivasi", quote: "Saya ingin lulus tepat waktu", source: "Wawancara 1", theme: "Faktor internal" },
      { id: newCodeId(), code: "Dukungan teman", quote: "Belajar bareng bikin semangat", source: "Wawancara 2", theme: "Faktor eksternal" },
    ]);

    await addRevisions(id, [
      { id: newRevisionId(), chapter: "bab2", note: "Perbaiki rumusan masalah agar fokus dan terukur" },
    ]);

    await addPertemuan(id, {
      id: newPertemuanId(),
      dateAt: Date.now() - 7 * 86400000,
      agenda: "Bahas Bab 1 & rencana pengumpulan data",
      hasil: "Rumusan masalah disempurnakan; tambah definisi operasional variabel.",
      tindakLanjut: "Perbaiki rumusan masalah\nCari 5 jurnal terbaru",
    });

    return NextResponse.json({ id, editKey, title }, { status: 201 });
  } catch (e) {
    console.error("demo gagal:", e);
    return NextResponse.json({ error: "Gagal membuat proyek demo." }, { status: 500 });
  }
}
