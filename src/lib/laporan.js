import { babKosong, langkahBerikutnya, progresBab, tanggalWIB } from "./skripsi.js";
import { ringkasChecklist } from "./checklist.js";
import { skorKesiapan } from "./siap.js";

/** Tenggat belum selesai, urut tanggal; yang tanpa tenggat di akhir (urutan asli dipertahankan). */
export function daftarTenggat(tasks = []) {
  return tasks
    .filter((t) => !t.done)
    .sort((a, b) => {
      if (a.due_at == null && b.due_at == null) return 0;
      if (a.due_at == null) return 1;
      if (b.due_at == null) return -1;
      return a.due_at - b.due_at;
    });
}

/** Bahan siap-render untuk LaporanPanel; tanpa efek samping. */
export function dataLaporan(project = {}, now = Date.now()) {
  const revisions = project.revisions ?? [];
  const documents = project.documents ?? [];
  return {
    judul: project.title || "Proyek",
    tanggal: tanggalWIB(now),
    langkah: langkahBerikutnya({ documents, tasks: project.tasks ?? [], revisions }),
    bab: progresBab(documents),
    babKosong: babKosong(documents),
    revisiTerbuka: revisions.filter((r) => !r.done),
    revisiSelesai: revisions.filter((r) => r.done),
    milestones: project.milestones ?? [],
    tenggat: daftarTenggat(project.tasks ?? []),
    berkas: documents,
    jumlahKutipan: (project.quotes ?? []).length,
    jumlahCatatan: (project.notes ?? []).length,
    checklist: ringkasChecklist(project.checklist ?? []),
    siap: skorKesiapan(project, now),
  };
}
