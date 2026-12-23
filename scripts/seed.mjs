import path from "node:path";
import { fileURLToPath } from "node:url";
import { buatPdf } from "./lib/pdf-fixture.mjs";

try {
  process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".env"));
} catch {
  // .env tidak ada → pakai environment
}

const { addDocument, addTasks, createProject, insertChunks } = await import("../src/lib/db.js");
const { extractPdfPages } = await import("../src/lib/pdf.js");
const { chunkPages } = await import("../src/lib/retrieval.js");
const { embedPassages } = await import("../src/lib/embed.js");
const { newChunkId, newDocId, newEditKey, newProjectId, newTaskId } = await import("../src/lib/ids.js");
const { parseDeadlines } = await import("../src/lib/deadline.js");

const DOCS = [
  {
    title: "Metode Penelitian",
    pages: [
      "Penelitian ini memakai pendekatan kuantitatif dengan desain survei. Sampel terdiri dari enam puluh mahasiswa yang dipilih secara acak sederhana dari tiga program studi. Instrumen utama berupa kuesioner jam belajar harian dan nilai akhir semester.",
      "Analisis data dilakukan dalam dua tahap. Tahap pertama menghitung statistik deskriptif untuk melihat sebaran jam belajar dan nilai. Tahap kedua memakai regresi linear sederhana untuk menguji pengaruh jam belajar terhadap nilai dengan taraf signifikansi lima persen.",
      "Sebelum regresi dijalankan, peneliti memeriksa asumsi linearitas dan normalitas residual. Korelasi Pearson dipakai untuk melihat kekuatan hubungan, sedangkan uji t independen dipakai untuk membandingkan nilai antara mahasiswa yang tinggal di asrama dan yang pulang dari rumah.",
    ],
  },
  {
    title: "Statistika Dasar",
    pages: [
      "Uji t independen membandingkan rata-rata dua kelompok yang saling bebas. Rumusnya membagi selisih rata-rata dengan galat baku gabungan, lalu nilai t dibandingkan dengan distribusi t pada derajat kebebasan n1 plus n2 dikurangi dua.",
      "Chi-square menguji hubungan antara dua variabel kategorikal dengan membandingkan frekuensi teramati dan frekuensi harapan. Derajat kebebasannya adalah jumlah baris dikurangi satu dikali jumlah kolom dikurangi satu. Nilai p di bawah nol koma nol lima menunjukkan hubungan yang signifikan.",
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
  await addDocument({ id: docId, projectId: id, title: d.title, pages: pages.length });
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

console.log(`\nbuka: http://localhost:3000/p/${id}`);
console.log(`link edit: http://localhost:3000/p/${id}#k=${editKey}`);
