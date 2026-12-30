import { WIB_OFFSET_MS } from "./deadline.js";

export const CHAPTERS = {
  umum: "Umum",
  bab1: "Bab 1",
  bab2: "Bab 2",
  bab3: "Bab 3",
  bab4: "Bab 4",
  bab5: "Bab 5",
};

export const KINDS = {
  proposal: "Proposal",
  bab1: "Bab 1",
  bab2: "Bab 2",
  bab3: "Bab 3",
  bab4: "Bab 4",
  bab5: "Bab 5",
  jurnal: "Jurnal",
  lainnya: "Lainnya",
};

export const STATUSES = { draf: "Draf", revisi: "Revisi", final: "Final" };

/** Urutan tampil: bab1..bab5 dulu, lalu umum & lainnya. */
export const URUTAN_BAB = ["bab1", "bab2", "bab3", "bab4", "bab5", "umum"];

const BAB_KEYS = ["bab1", "bab2", "bab3", "bab4", "bab5"];

/** Label bab yang belum punya berkas sama sekali. */
export function babKosong(documents = []) {
  const ada = new Set(documents.map((d) => d.kind));
  return BAB_KEYS.filter((k) => !ada.has(k)).map((k) => KINDS[k]);
}

const PRIORITAS_STATUS = { draf: 1, revisi: 2, final: 3 };

/** Status tiap bab dari dokumen ber-kind babX (final > revisi > draf); null kalau belum ada berkas. */
export function progresBab(documents = []) {
  return BAB_KEYS.map((kind) => {
    let status = null;
    for (const d of documents) {
      if (d.kind !== kind) continue;
      const s = Object.hasOwn(PRIORITAS_STATUS, d.status) ? d.status : "draf";
      if (!status || PRIORITAS_STATUS[s] > PRIORITAS_STATUS[status]) status = s;
    }
    return { kind, label: KINDS[kind], status };
  });
}

/** Langkah paling mendesak + tab tujuan tombol "Buka langkah ini". Aturan pertama yang cocok menang. */
export function langkahBerikutnyaDetail({ documents = [], tasks = [], revisions = [] } = {}) {
  const rev = revisions.find((r) => !r.done);
  if (rev) {
    return {
      tab: "bimbingan",
      pesan: `Selesaikan revisi "${rev.note}" (${CHAPTERS[rev.chapter] ?? CHAPTERS.umum}).`,
    };
  }

  const due = tasks
    .filter((t) => !t.done && t.due_at != null)
    .sort((a, b) => a.due_at - b.due_at)[0];
  if (due) return { tab: "tenggat", pesan: `Kejar tenggat "${due.title}".` };

  if (!documents.some((d) => (d.chunks ?? 0) > 0)) {
    return { tab: "berkas", pesan: "Unggah PDF bahan pertama (proposal atau Bab 1) supaya bisa ditanya." };
  }

  const kosong = babKosong(documents);
  if (kosong.length) return { tab: "berkas", pesan: `Lengkapi berkas: belum ada ${kosong.join(", ")}.` };

  return { tab: "data", pesan: "Revisi dan tenggat sudah beres. Tanya bahan atau uji data." };
}

/** Satu kalimat langkah paling mendesak; aturan pertama yang cocok menang. */
export function langkahBerikutnya(project) {
  return langkahBerikutnyaDetail(project).pesan;
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "24 Des 2026" menurut WIB (UTC+7). */
export function tanggalWIB(now = Date.now()) {
  const d = new Date(now + WIB_OFFSET_MS);
  return `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

const urutBab = (a, b) => {
  const ia = URUTAN_BAB.indexOf(a.chapter);
  const ib = URUTAN_BAB.indexOf(b.chapter);
  return (ia === -1 ? URUTAN_BAB.length : ia) - (ib === -1 ? URUTAN_BAB.length : ib);
};

const barisCatatan = (r) => `- ${CHAPTERS[r.chapter] ?? CHAPTERS.umum}: ${r.note}`;

/** Teks polos siap tempel ke chat dosen. */
export function ringkasanBimbingan({ title = "", revisions = [], now = Date.now() } = {}) {
  if (!revisions.length) return "Belum ada catatan bimbingan.";
  const tanggal = tanggalWIB(now);
  const terbuka = revisions.filter((r) => !r.done).sort(urutBab); // sort stabil: urutan input dipertahankan
  const selesai = revisions.filter((r) => r.done).sort(urutBab);
  const bagian = [];
  if (terbuka.length) bagian.push(`Masih dikerjakan (${terbuka.length}):\n${terbuka.map(barisCatatan).join("\n")}`);
  if (selesai.length) bagian.push(`Sudah selesai (${selesai.length}):\n${selesai.map(barisCatatan).join("\n")}`);
  return `Ringkasan bimbingan — ${title || "Proyek"}\n${tanggal}\n\n${bagian.join("\n\n")}`;
}

/** "" / null → url null; http(s):// ≤500 karakter → url bersih; selain itu { ok: false }. */
export function cekUrl(v) {
  if (v == null || v === "") return { ok: true, url: null };
  if (typeof v !== "string") return { ok: false };
  const s = v.trim();
  if (!s) return { ok: true, url: null };
  if (s.length > 500 || !/^https?:\/\/\S+$/i.test(s)) return { ok: false };
  return { ok: true, url: s };
}
