import path from "node:path";
import { fileURLToPath } from "node:url";
import { buatPdf } from "./lib/pdf-fixture.mjs";

try {
  process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".env"));
} catch {
  // .env tidak ada → pakai environment
}

const {
  addActivity,
  addAdminItems,
  addComment,
  addDocument,
  addMilestones,
  addNote,
  addOutlineItems,
  addQuote,
  addKorpus,
  addRevisions,
  addSnapshot,
  addTasks,
  createProject,
  getProject,
  insertChunks,
  setChecklistItem,
  updateMilestoneDone,
  updateRevisionDone,
  upsertLog,
} = await import("../src/lib/db.js");
const { ADMIN_SIDANG } = await import("../src/lib/alur.js");
const { buatBackup } = await import("../src/lib/backup.js");
const { ringkasSnapshot } = await import("../src/lib/snapshot.js");
const { extractPdfPages } = await import("../src/lib/pdf.js");
const { hariWIB } = await import("../src/lib/log.js");
const { chunkPages } = await import("../src/lib/retrieval.js");
const { embedPassages } = await import("../src/lib/embed.js");
const {
  newChunkId,
  newActivityId,
  newAdminId,
  newCommentId,
  newDocId,
  newEditKey,
  newMilestoneId,
  newNoteId,
  newOutlineId,
  newProjectId,
  newQuoteId,
  newKorpusId,
  newRevisionId,
  newSnapshotId,
  newTaskId,
} = await import("../src/lib/ids.js");
const { parseDeadlines } = await import("../src/lib/deadline.js");

const DOCS = [
  {
    title: "Metode Penelitian",
    kind: "bab3",
    status: "draf",
    pages: [
      "Penelitian ini memakai pendekatan kuantitatif dengan desain survei. Sampel terdiri dari enam puluh mahasiswa yang dipilih secara acak sederhana dari tiga program studi. Menurut Sugiyono (2020), instrumen utama berupa kuesioner jam belajar harian dan nilai akhir semester.",
      "Analisis data dilakukan dalam dua tahap. Tahap pertama menghitung statistik deskriptif untuk melihat sebaran jam belajar dan nilai. Tahap kedua memakai regresi linear sederhana untuk menguji pengaruh jam belajar terhadap nilai dengan taraf signifikansi lima persen.",
      "Sebelum regresi dijalankan, peneliti memeriksa asumsi linearitas dan normalitas residual. Korelasi Pearson dipakai untuk melihat kekuatan hubungan, sedangkan uji t independen dipakai untuk membandingkan nilai antara mahasiswa yang tinggal di asrama dan yang pulang dari rumah.",
    ],
  },
  {
    title: "Statistika Dasar",
    kind: "jurnal",
    status: "final",
    pages: [
      "Uji t independen membandingkan rata-rata dua kelompok yang saling bebas (Creswell & Creswell, 2018, hlm. 45). Rumusnya membagi selisih rata-rata dengan galat baku gabungan, lalu nilai t dibandingkan dengan distribusi t pada derajat kebebasan n1 plus n2 dikurangi dua.",
      "Chi-square menguji hubungan antara dua variabel kategorikal dengan membandingkan frekuensi teramati dan frekuensi harapan. Derajat kebebasannya adalah jumlah baris dikurangi satu dikali jumlah kolom dikurangi satu. Nilai p di bawah nol koma nol lima menunjukkan hubungan yang signifikan. Penelitian terdahulu juga menemukan pola serupa (Gunawan, 2019).",
      "Regresi linear sederhana menduga hubungan linear antara satu prediktor dan satu respons. Nilai R kuadrat menunjukkan porsi variasi respons yang bisa dijelaskan prediktor, sedangkan uji F menguji apakah koefisien kemiringan berbeda dari nol.",
    ],
  },
];

const id = newProjectId();
const editKey = newEditKey();
await createProject({ id, title: "Skripsi — contoh", editKey });

for (const d of DOCS) {
  const pages = await extractPdfPages(await buatPdf(d.pages));
  const chunks = chunkPages(pages);
  const vectors = await embedPassages(chunks.map((c) => c.text));
  const docId = newDocId();
  await addDocument({
    id: docId,
    projectId: id,
    title: d.title,
    pages: pages.length,
    kind: d.kind,
    status: d.status,
  });
  await insertChunks(
    chunks.map((c, i) => ({
      id: newChunkId(),
      project_id: id,
      document_id: docId,
      page: c.page,
      text: c.text,
      embedding: vectors[i],
    })),
  );
  console.log(`dokumen "${d.title}": ${pages.length} halaman, ${chunks.length} potongan`);
}

const tasks = parseDeadlines("Tugas makalah statistika besok jam 23.59\nPresentasi kelompok 3 hari lagi jam 10.00\nBaca bab 4", Date.now()).map(
  (t) => ({ id: newTaskId(), title: t.title, due_at: t.due_at }),
);
await addTasks(id, tasks);
console.log(`tugas: ${tasks.length}`);

await addDocument({
  id: newDocId(),
  projectId: id,
  title: "Draf Bab 1 revisi 3.docx",
  pages: 0,
  kind: "bab1",
  status: "revisi",
  url: "https://drive.google.com/drive/folders/contoh",
});

const revisi = [
  { id: newRevisionId(), chapter: "bab1", note: "Perbaiki rumusan masalah dan batasan penelitian" },
  { id: newRevisionId(), chapter: "bab2", note: "Tambah 5 jurnal terbaru (minimal 2021)" },
  { id: newRevisionId(), chapter: "umum", note: "Kirim draf bab 1–3 ke dosen sebelum Jumat" },
];
await addRevisions(id, revisi);
await updateRevisionDone(revisi[0].id, true);
console.log(`catatan bimbingan: ${revisi.length} (1 selesai)`);

const kutipan = [
  {
    id: newQuoteId(),
    text: "Uji t independen membandingkan rata-rata dua kelompok yang saling bebas.",
    author: "Sugiyono",
    year: 2020,
    title: "Metode Penelitian Kuantitatif",
    source: "Alfabeta",
    page: "187",
    url: null,
    chapter: "bab3",
  },
  {
    id: newQuoteId(),
    text: "Regresi linear sederhana menduga hubungan linear antara satu prediktor dan satu respons.",
    author: "Creswell, J. W.",
    year: 2018,
    title: "Research Design: Qualitative, Quantitative, and Mixed Methods Approaches",
    source: "SAGE Publications",
    page: "150",
    url: null,
    chapter: "bab3",
  },
];
for (const q of kutipan) await addQuote(id, q);
console.log(`kutipan: ${kutipan.length}`);

const korpus = [
  {
    id: newKorpusId(),
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    source: "youtube",
    author: "Rick Astley",
    title: "Contoh video YouTube untuk korpus",
    body: "Teks contoh: transkrip tidak diambil otomatis oleh server; tempel manual atau pakai CLI Python.",
  },
  {
    id: newKorpusId(),
    url: "https://x.com/jack/status/20",
    source: "x",
    author: "jack",
    title: null,
    body: "just setting up my twttr",
  },
];
await addKorpus(id, korpus);
console.log(`korpus: ${korpus.length}`);

const HARI = 86400000;
const nowMs = Date.now();
const milestone = [
  { id: newMilestoneId(), title: "Seminar proposal", due_at: nowMs - 7 * HARI },
  { id: newMilestoneId(), title: "Draf Bab 1–3 ke pembimbing", due_at: nowMs + 14 * HARI },
  { id: newMilestoneId(), title: "Sidang skripsi", due_at: nowMs + 45 * HARI },
];
await addMilestones(id, milestone);
await updateMilestoneDone(milestone[0].id, true);
console.log(`milestone: ${milestone.length} (1 selesai)`);

const logHari = [
  [0, 250, 40],
  [1, 320, 50],
  [2, 180, 30],
  [3, 100, 20],
];
for (const [selisih, words, minutes] of logHari) {
  await upsertLog(id, hariWIB(nowMs - selisih * HARI), words, minutes);
}
console.log(`log menulis: ${logHari.length} hari`);

const cekSeed = [
  ["bab1", 0],
  ["bab1", 1],
  ["bab1", 2],
  ["bab2", 0],
  ["bab3", 0],
];
for (const [kind, idx] of cekSeed) await setChecklistItem(id, kind, idx, true);
console.log(`checklist: ${cekSeed.length}/18 butir`);

const catatan = [
  {
    id: newNoteId(),
    title: "Ide Penelitian",
    body: "Pengaruh jam belajar terhadap nilai akhir semester. Bandingkan dengan [[Rumusan Masalah]] dan [[Metode Penelitian]].",
  },
  {
    id: newNoteId(),
    title: "Rumusan Masalah",
    body: "Apakah jam belajar berpengaruh terhadap nilai akhir semester?\nLihat [[Ide Penelitian]].",
  },
  {
    id: newNoteId(),
    title: "Metode Penelitian",
    body: "Regresi linear sederhana, 60 responden. Dasar teori: [[Teori Belajar]].",
  },
];
for (const n of catatan) await addNote(id, n);
console.log(`catatan: ${catatan.length} (1 tautan belum ada)`);

const outlineSeed = [
  ["bab1", "Latar belakang masalah", true],
  ["bab1", "Rumusan masalah", true],
  ["bab1", "Tujuan penelitian", false],
  ["bab2", "Landasan teori", false],
  ["bab3", "Populasi dan sampel", false],
];
await addOutlineItems(
  id,
  outlineSeed.map(([chapter, title, done]) => ({ id: newOutlineId(), chapter, title, done })),
);
console.log(`outline: ${outlineSeed.length} subbab (2 selesai)`);

const adminSeed = ADMIN_SIDANG.map((title, i) => ({ id: newAdminId(), title, done: i === 0 }));
await addAdminItems(id, adminSeed);
console.log(`kelengkapan sidang: ${adminSeed.length} (1 selesai)`);

await addComment(id, {
  id: newCommentId(),
  target: "bimbingan",
  authorRole: "dosen",
  authorName: "Pak Budi",
  body: "Bab 2 masih perlu tambahan penelitian terdahulu; rapikan juga sitasi (Gunawan, 2019).",
});
await addActivity(id, {
  id: newActivityId(),
  role: "dosen",
  name: "Pak Budi",
  aksi: "menambah komentar (Bimbingan)",
});
console.log("komentar contoh: 1 (dari pembimbing)");

const proyekAwal = await getProject(id);
const dataAwal = buatBackup(proyekAwal, null, Date.now());
await addSnapshot(id, {
  id: newSnapshotId(),
  label: "Versi awal setelah seed",
  ringkas: ringkasSnapshot(dataAwal),
  data: dataAwal,
});
console.log("snapshot contoh: 1 (Versi awal setelah seed)");

const BASE = (process.env.APP_URL || "http://localhost:3105").replace(/\/$/, "");
console.log(`\nbuka: ${BASE}/p/${id}`);
console.log(`link edit: ${BASE}/p/${id}#k=${editKey}`);
console.log("(ganti APP_URL bila server All Three jalan di port lain, mis. APP_URL=http://localhost:3000)");
