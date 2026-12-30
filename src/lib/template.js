import { ADMIN_SIDANG, OUTLINE_BAB } from "./alur.js";

const HARI = 86400000;

const LABEL_BAB = { bab1: "Bab 1", bab2: "Bab 2", bab3: "Bab 3", bab4: "Bab 4", bab5: "Bab 5" };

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
  mixed: {
    bab1: OUTLINE_BAB.bab1,
    bab2: OUTLINE_BAB.bab2,
    bab3: [
      "Desain metode campuran",
      "Populasi, sampel & informan",
      "Instrumen kuantitatif & pedoman kualitatif",
      "Prosedur pengumpulan data",
      "Teknik analisis & integrasi data",
    ],
    bab4: ["Deskripsi data", "Hasil kuantitatif", "Temuan kualitatif", "Integrasi & pembahasan"],
    bab5: OUTLINE_BAB.bab5,
  },
  rnd: {
    bab1: ["Latar belakang masalah", "Rumusan masalah", "Tujuan & manfaat", "Spesifikasi produk"],
    bab2: ["Kajian teori", "Penelitian relevan", "Kerangka berpikir"],
    bab3: ["Model pengembangan", "Prosedur pengembangan", "Instrumen validasi ahli", "Uji coba produk"],
    bab4: ["Hasil validasi ahli", "Hasil uji coba", "Revisi produk", "Pembahasan"],
    bab5: ["Kesimpulan", "Keterbatasan", "Saran"],
  },
  magang: {
    bab1: ["Latar belakang", "Rumusan masalah / fokus kajian", "Tujuan & manfaat"],
    bab2: ["Profil instansi", "Struktur organisasi", "Bidang kerja / unit penempatan"],
    bab3: ["Waktu & tempat pelaksanaan", "Uraian kegiatan", "Metode pelaksanaan"],
    bab4: ["Analisis hasil kerja", "Kendala & solusi", "Pembahasan"],
    bab5: ["Kesimpulan", "Saran"],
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
  mixed: [
    "Tentukan topik & pertanyaan penelitian",
    "Susun proposal (Bab 1–3)",
    "Kumpulkan data kuantitatif & kualitatif",
    "Integrasikan temuan & tulis Bab 4",
    "Rapikan naskah & siapkan sidang",
  ],
  rnd: [
    "Tentukan masalah & spesifikasi produk",
    "Susun proposal (Bab 1–3)",
    "Rancang & validasi produk",
    "Uji coba, revisi, & tulis Bab 4",
    "Rapikan laporan & siapkan sidang",
  ],
  magang: [
    "Konfirmasi tempat & persyaratan magang",
    "Susun rencana kegiatan (Bab 1–3)",
    "Jalankan magang & catat log harian",
    "Analisis hasil kerja & tulis Bab 4",
    "Rapikan laporan & presentasi akhir",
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
  mixed: [
    ["Draf proposal (Bab 1–3)", 14],
    ["Seminar proposal", 30],
    ["Data & analisis lengkap", 60],
    ["Sidang skripsi", 120],
  ],
  rnd: [
    ["Draf proposal (Bab 1–3)", 14],
    ["Seminar proposal", 30],
    ["Produk & uji coba selesai", 60],
    ["Laporan & sidang", 120],
  ],
  magang: [
    ["Mulai magang / PKL", 7],
    ["Draf laporan Bab 1–3", 30],
    ["Selesai magang", 60],
    ["Laporan final & presentasi", 90],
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
  mixed: [
    {
      title: "Pedoman Wawancara",
      body: "Pertanyaan terbuka untuk informan kualitatif. Kelompokkan sesuai subbab Bab 3.\nCatat informan di [[Catatan Lapangan]].",
    },
    {
      title: "Kerangka Koding",
      body: "Kode → kategori → tema dari data kualitatif. Simpan kutipan pendukung di [[Catatan Lapangan]].",
    },
    {
      title: "Catatan Lapangan",
      body: "Tanggal, informan, tempat, temuan penting. Kaitkan dengan [[Pedoman Wawancara]] dan hasil kuesioner.",
    },
  ],
  rnd: [
    {
      title: "Catatan Validasi Ahli",
      body: "Nama validator, bidang keahlian, aspek yang dinilai, skor, dan saran perbaikan untuk produk.",
    },
    {
      title: "Catatan Uji Coba Produk",
      body: "Siapa yang mencoba, jumlah subjek, hasil, kendala, dan revisi produk. Kaitkan dengan [[Catatan Validasi Ahli]].",
    },
    {
      title: "Peta Draf Produk",
      body: "Daftar komponen produk dan status (draf/uji coba/final). Catat perubahan tiap revisi di [[Catatan Uji Coba Produk]].",
    },
  ],
  magang: [
    {
      title: "Profil Instansi",
      body: "Nama instansi, alamat, bidang usaha/kegiatan, struktur organisasi singkat, dan unit tempat penempatan.",
    },
    {
      title: "Log Harian Magang",
      body: "Tanggal, kegiatan, pemberi tugas, hasil, dan kendala. Rekap mingguan untuk Bab 3 dan [[Refleksi Kompetensi]].",
    },
    {
      title: "Refleksi Kompetensi",
      body: "Keterampilan teknis & nonteknis yang berkembang, perbandingan teori kuliah vs praktik, dan rencana pengembangan diri.",
    },
  ],
  makalah: [
    {
      title: "Daftar Pustaka",
      body: "Kumpulkan referensi di tab Kutipan, lalu salin daftar pustaka ke sini.\nKaitkan dengan [[Ide Penelitian]].",
    },
  ],
};

const ADMIN_TEMPLATE = {
  makalah: [],
  magang: [
    "Buku panduan magang",
    "Surat pengantar magang",
    "Lembar bimbingan internal",
    "Form penilaian pembimbing lapangan",
    "Laporan magang final (PDF)",
    "Slide presentasi laporan",
  ],
};

const META = {
  kuantitatif: {
    label: "Skripsi kuantitatif",
    untuk: "Sains, teknik, ekonomi, pendidikan — data angka & uji statistik",
    deskripsi: "Subbab standar tiap bab, 4 milestone, 5 tugas, 6 syarat sidang, 3 catatan kerangka.",
  },
  kualitatif: {
    label: "Skripsi kualitatif",
    untuk: "Sosial, humaniora, pendidikan — wawancara & analisis tematik",
    deskripsi: "Subbab versi kualitatif (wawancara, triangulasi), 4 milestone, 5 tugas, 6 syarat sidang, catatan pedoman wawancara & koding.",
  },
  mixed: {
    label: "Skripsi metode campuran (mixed)",
    untuk: "Sosial, kesehatan, pendidikan — kuantitatif + kualitatif sekaligus",
    deskripsi: "Subbab dengan integrasi data kuantitatif & kualitatif, 4 milestone, 5 tugas, 6 syarat sidang, catatan wawancara & koding.",
  },
  rnd: {
    label: "Penelitian & pengembangan (R&D)",
    untuk: "Pendidikan, teknik, desain — merancang produk & uji coba",
    deskripsi: "Subbab spesifikasi produk, validasi ahli, uji coba, dan revisi, 4 milestone, 5 tugas, 6 syarat sidang, catatan validasi & uji coba.",
  },
  magang: {
    label: "Laporan magang / PKL / kerja praktik",
    untuk: "Vokasi, teknik, bisnis, manajemen — pengalaman industri",
    deskripsi: "Subbab laporan magang (profil instansi, uraian kegiatan, analisis), 4 milestone, 5 tugas, 6 kelengkapan khusus magang, catatan log harian.",
  },
  makalah: {
    label: "Makalah",
    untuk: "Tugas mata kuliah — 3 bab ringkas",
    deskripsi: "3 bab (pendahuluan, pembahasan, penutup), 2 milestone, 4 tugas, catatan Daftar Pustaka.",
  },
};

export const TEMPLATES = ["kuantitatif", "kualitatif", "mixed", "rnd", "magang", "makalah"];

const adminUntuk = (id) => ADMIN_TEMPLATE[id] ?? ADMIN_SIDANG;

const kanonik = (id) => (id === "skripsi" ? "kuantitatif" : id);

/** Id template dari input API ('skripsi' = alias kuantitatif); null bila kosong, undefined bila tak dikenal. */
export function idTemplate(v) {
  if (v == null || v === "") return null;
  if (v === "skripsi") return "kuantitatif";
  return typeof v === "string" && Object.hasOwn(OUTLINE, v) ? v : undefined;
}

/** Isi awal proyek baru untuk template tertentu, atau null bila id tidak dikenal. */
export function templateProyek(id, now = Date.now()) {
  id = kanonik(id);
  if (typeof id !== "string" || !Object.hasOwn(OUTLINE, id)) return null;
  const tasks = TUGAS[id].map((title) => ({ title, done: false }));
  const milestones = MILESTONE[id].map(([title, hari]) => ({ title, due_at: now + hari * HARI, done: false }));
  const outline = Object.entries(OUTLINE[id]).flatMap(([chapter, items]) =>
    items.map((title) => ({ chapter, title, done: false })),
  );
  const admin = adminUntuk(id).map((title) => ({ title, url: null, done: false }));
  const notes = [...CATATAN_DASAR, ...(CATATAN_TAMBAHAN[id] ?? [])];
  return { tasks, milestones, outline, admin, notes };
}

/** Ringkasan template untuk UI: label, sasaran jurusan, deskripsi, isi bab & catatan. */
export function infoTemplate(id) {
  id = kanonik(id);
  if (typeof id !== "string" || !Object.hasOwn(OUTLINE, id)) return null;
  const bab = Object.entries(OUTLINE[id]).map(([chapter, judul]) => ({
    chapter,
    label: LABEL_BAB[chapter] ?? chapter,
    jumlah: judul.length,
    judul,
  }));
  const catatan = [...CATATAN_DASAR, ...(CATATAN_TAMBAHAN[id] ?? [])].map((n) => n.title);
  return {
    id,
    label: META[id].label,
    untuk: META[id].untuk,
    deskripsi: META[id].deskripsi,
    bab,
    catatan,
    tugas: TUGAS[id].length,
    milestone: MILESTONE[id].length,
    admin: adminUntuk(id).length,
    outline: bab.reduce((n, b) => n + b.jumlah, 0),
  };
}

/** Kompatibilitas lama: template skripsi = kuantitatif. */
export function templateSkripsi(now = Date.now()) {
  return templateProyek("kuantitatif", now);
}

