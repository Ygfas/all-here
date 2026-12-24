import { ADMIN_SIDANG, OUTLINE_BAB } from "./alur.js";

const HARI = 86400000;

const CATATAN_DASAR = [
  {
    title: "Ide Penelitian",
    body: "Tulis topik dan alasan memilihnya di sini.\nLalu kembangkan [[Rumusan Masalah]] dan [[Metode Penelitian]].",
  },
  {
    title: "Rumusan Masalah",
    body: "Tuliskan 1–3 pertanyaan penelitian. Kaitkan dengan [[Ide Penelitian]].",
  },
  {
    title: "Metode Penelitian",
    body: "Jenis pendekatan, sampel, dan teknik analisis. Lihat [[Ide Penelitian]] dan rencana subbab di tab Alur.",
  },
];

const OUTLINE = {
  kuantitatif: OUTLINE_BAB,
  kualitatif: {
    bab1: OUTLINE_BAB.bab1,
    bab2: OUTLINE_BAB.bab2,
    bab3: [
      "Pendekatan & desain kualitatif",
      "Informan & teknik sampling",
      "Teknik pengumpulan data (wawancara/observasi/dokumentasi)",
      "Analisis data & triangulasi",
    ],
    bab4: ["Deskripsi data", "Temuan", "Pembahasan"],
    bab5: OUTLINE_BAB.bab5,
  },
  makalah: {
    bab1: ["Pendahuluan", "Rumusan masalah"],
    bab2: ["Pembahasan", "Analisis"],
    bab3: ["Kesimpulan", "Saran"],
  },
};

const TUGAS = {
  kuantitatif: [
    "Tentukan topik & rumusan masalah",
    "Susun proposal (Bab 1–3)",
    "Kumpulkan data / responden",
    "Olah data & tulis Bab 4",
    "Rapikan naskah & siapkan sidang",
  ],
  kualitatif: [
    "Tentukan topik & pertanyaan penelitian",
    "Susun proposal (Bab 1–3)",
    "Wawancara/observasi informan",
    "Analisis tematik & tulis Bab 4",
    "Rapikan naskah & siapkan sidang",
  ],
  makalah: ["Tentukan topik & rumusan masalah", "Kumpulkan referensi", "Tulis pembahasan", "Rapikan & kumpulkan"],
};

const MILESTONE = {
  kuantitatif: [
    ["Draf proposal (Bab 1–3)", 14],
    ["Seminar proposal", 30],
    ["Draf Bab 4–5", 60],
    ["Sidang skripsi", 120],
  ],
  kualitatif: [
    ["Draf proposal (Bab 1–3)", 14],
    ["Seminar proposal", 30],
    ["Draf Bab 4–5", 60],
    ["Sidang skripsi", 120],
  ],
  makalah: [
    ["Draf makalah", 7],
    ["Kumpulkan makalah", 14],
  ],
};

const CATATAN_TAMBAHAN = {
  kualitatif: [
    {
      title: "Pedoman Wawancara",
      body: "Daftar pertanyaan terbuka per informan. Kelompokkan sesuai subbab di tab Alur (Bab 3).\nCatat informan di [[Catatan Lapangan]].",
    },
    {
      title: "Kerangka Koding",
      body: "Kode → kategori → tema. Simpan kutipan pendukung di [[Catatan Lapangan]].",
    },
    {
      title: "Catatan Lapangan",
      body: "Tanggal, informan, tempat, temuan penting. Kaitkan dengan [[Pedoman Wawancara]].",
    },
  ],
  makalah: [
    {
      title: "Daftar Pustaka",
      body: "Kumpulkan referensi di tab Kutipan, lalu salin daftar pustaka ke sini.\nKaitkan dengan [[Ide Penelitian]].",
    },
  ],
};

export const TEMPLATES = ["kuantitatif", "kualitatif", "makalah"];

/** Id template dari input API ('skripsi' = alias kuantitatif); null bila kosong, undefined bila tak dikenal. */
export function idTemplate(v) {
  if (v == null || v === "") return null;
  if (v === "skripsi") return "kuantitatif";
  return typeof v === "string" && Object.hasOwn(OUTLINE, v) ? v : undefined;
}

/** Isi awal proyek baru untuk template tertentu, atau null bila id tidak dikenal. */
export function templateProyek(id, now = Date.now()) {
  if (id === "skripsi") id = "kuantitatif";
  if (typeof id !== "string" || !Object.hasOwn(OUTLINE, id)) return null;
  const tasks = TUGAS[id].map((title) => ({ title, done: false }));
  const milestones = MILESTONE[id].map(([title, hari]) => ({ title, due_at: now + hari * HARI, done: false }));
  const outline = Object.entries(OUTLINE[id]).flatMap(([chapter, items]) =>
    items.map((title) => ({ chapter, title, done: false })),
  );
  const admin = id === "makalah" ? [] : ADMIN_SIDANG.map((title) => ({ title, url: null, done: false }));
  const notes = [...CATATAN_DASAR, ...(CATATAN_TAMBAHAN[id] ?? [])];
  return { tasks, milestones, outline, admin, notes };
}

/** Kompatibilitas lama: template skripsi = kuantitatif. */
export function templateSkripsi(now = Date.now()) {
  return templateProyek("kuantitatif", now);
}
