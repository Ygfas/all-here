import { progresBab } from "./skripsi.js";
import { ringkasChecklist } from "./checklist.js";

/**
 * Skor kesiapan sidang 0–100 (bobot tetap, deterministik):
 * bab final 40, checklist struktur 20, revisi bimbingan 20, milestone 10, tenggat terkendali 10.
 */
export function skorKesiapan(project = {}, now = Date.now()) {
  const documents = project.documents ?? [];
  const bab = progresBab(documents);
  const finalCount = bab.filter((b) => b.status === "final").length;
  const babPoin = Math.round((finalCount / bab.length) * 40);

  const cek = ringkasChecklist(project.checklist ?? []);
  const cekPoin = cek.total ? Math.round((cek.selesai / cek.total) * 20) : 0;

  const revisi = project.revisions ?? [];
  const revPoin = revisi.length === 0 ? 20 : Math.round((revisi.filter((r) => r.done).length / revisi.length) * 20);

  const ms = project.milestones ?? [];
  const msPoin = ms.length === 0 ? 0 : Math.round((ms.filter((m) => m.done).length / ms.length) * 10);

  const terlambat = (project.tasks ?? []).filter((t) => !t.done && t.due_at != null && t.due_at < now).length;
  const tenggatPoin = Math.max(0, 10 - 5 * terlambat);

  const skor = Math.max(0, Math.min(100, babPoin + cekPoin + revPoin + msPoin + tenggatPoin));
  return {
    skor,
    label: skor >= 80 ? "Siap sidang" : skor >= 50 ? "Hampir siap" : "Masih jauh",
    rincian: [
      { label: "Bab final", poin: babPoin, maks: 40 },
      { label: "Checklist struktur", poin: cekPoin, maks: 20 },
      { label: "Revisi bimbingan", poin: revPoin, maks: 20 },
      { label: "Milestone", poin: msPoin, maks: 10 },
      { label: "Tenggat terkendali", poin: tenggatPoin, maks: 10 },
    ],
  };
}
