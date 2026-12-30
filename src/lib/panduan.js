export const LANGKAH_PANDUAN = [
  {
    judul: "Tentukan topik & jenis karya",
    isi: "Pilih template saat membuat proyek (kuantitatif, kualitatif, campuran, R&D, magang/PKL, atau makalah). Semua bisa diubah kapan saja.",
    tabs: ["alur", "catatan"],
  },
  {
    judul: "Kumpulkan bahan & referensi",
    isi: "Unggah PDF bab/jurnal, simpan kutipan penting, atau tempel tautan YouTube/TikTok/X ke Korpus. Catat juga sumber yang belum sempat dibaca.",
    tabs: ["berkas", "kutipan", "korpus"],
  },
  {
    judul: "Susun kerangka & proposal",
    isi: "Centang subbab di Alur, tulis draf Bab 1–3 di Naskah, dan minta pendapat pembimbing lewat link di Kolaborasi.",
    tabs: ["alur", "naskah", "kolaborasi"],
  },
  {
    judul: "Kumpulkan & olah data",
    isi: "Data angka? Bersihkan CSV lalu pilih uji statistik di tab Data (semuanya di browser). Data wawancara? Transkrip audio dan koding temanya.",
    tabs: ["data", "koding"],
  },
  {
    judul: "Tulis, uji kritis, revisi",
    isi: "Tulis Bab 4–5, jalankan Uji kritis untuk menemukan klaim tanpa sitasi atau kata lemah, lalu tindak lanjuti catatan revisi dosen.",
    tabs: ["naskah", "kritis", "bimbingan"],
  },
  {
    judul: "Siapkan sidang & kelengkapan",
    isi: "Perbarui timeline, cek kelengkapan dan skor kesiapan, cetak Laporan bimbingan, lalu latihan menjawab pertanyaan sidang.",
    tabs: ["timeline", "checklist", "laporan", "sidang"],
  },
];

export const GLOSARIUM = [
  {
    istilah: "Proposal penelitian",
    arti: "Rencana penelitian Bab 1–3 (latar belakang, tinjauan pustaka, metode) yang diujikan sebelum penelitian dimulai.",
  },
  {
    istilah: "Tinjauan pustaka",
    arti: "Rangkuman penelitian/teori sebelumnya yang menjadi dasar penelitian Anda; biasanya Bab 2.",
  },
  {
    istilah: "Kerangka berpikir",
    arti: "Alur logis hubungan antar variabel atau konsep yang menjelaskan mengapa penelitian dilakukan.",
  },
  {
    istilah: "Hipotesis",
    arti: "Dugaan sementara yang bisa diuji dengan data (umumnya kuantitatif: H0 dan H1).",
  },
  {
    istilah: "Variabel bebas & terikat",
    arti: "Variabel bebas (X) adalah yang memengaruhi/menjadi sebab; variabel terikat (Y) adalah yang dipengaruhi/akibat.",
  },
  {
    istilah: "Populasi & sampel",
    arti: "Populasi = seluruh objek penelitian; sampel = bagian yang diteliti. Jelaskan teknik penarikan sampel di Bab 3.",
  },
  {
    istilah: "Instrumen penelitian",
    arti: "Alat pengumpul data: angket/kuesioner, panduan wawancara, lembar observasi, atau tes.",
  },
  {
    istilah: "Validitas & reliabilitas",
    arti: "Validitas = sejauh mana alat mengukur hal yang benar; reliabilitas = kekonsistenan hasil. Untuk kuesioner, uji dengan Cronbach alpha.",
  },
  {
    istilah: "Uji asumsi",
    arti: "Pemeriksaan syarat sebelum uji statistik: normalitas (Shapiro-Wilk) dan homogenitas (Levene).",
  },
  {
    istilah: "Statistik parametrik vs nonparametrik",
    arti: "Parametrik (uji t, ANOVA, Pearson) dipakai bila asumsi normal/homogen terpenuhi; bila tidak, pakai Wilcoxon, Mann-Whitney, Spearman.",
  },
  {
    istilah: "Triangulasi",
    arti: "Membandingkan data dari beberapa sumber/teknik/waktu untuk memperkuat temuan kualitatif.",
  },
  {
    istilah: "Analisis tematik",
    arti: "Mengelompokkan kutipan menjadi kode lalu tema; simpulkan pola dan sertakan kutipan pendukung.",
  },
  {
    istilah: "Penelitian R&D",
    arti: "Penelitian pengembangan: merancang produk, memvalidasi ke ahli, mengujicobakan, lalu merevisi berdasarkan hasil.",
  },
  {
    istilah: "Laporan magang / PKL",
    arti: "Laporan kegiatan kerja praktik: profil instansi, uraian kegiatan, analisis hasil kerja, kendala, dan solusi.",
  },
  {
    istilah: "Sitasi & daftar pustaka",
    arti: "Sitasi menandai sumber di dalam teks, mis. (Sugiyono, 2020); daftar pustaka memuat rincian lengkapnya, urut abjad.",
  },
  {
    istilah: "Sidang / ujian akhir",
    arti: "Presentasi dan tanya jawab hasil karya di depan penguji; siapkan slide, naskah final, dan jawaban atas pertanyaan kritis.",
  },
];

/**
 * Status 6 langkah panduan dari isi proyek: {langkah:[{selesai, aktif}], aktif, semuaSelesai}.
 * adaDataset = dataset CSV tersimpan di browser (tidak ada di DB proyek).
 */
export function progresLangkah(project = {}, { adaDataset = false } = {}) {
  const p = project ?? {};
  const naskah = Array.isArray(p.naskah) ? p.naskah : [];
  const terisi = naskah.filter((n) => String(n?.body ?? "").trim()).length;
  const revisi = Array.isArray(p.revisions) ? p.revisions : [];
  const revisiTerbuka = revisi.filter((r) => !r.done).length;
  const selesai = [
    Boolean(String(p.title ?? "").trim()) || (p.outline ?? []).length > 0 || (p.notes ?? []).length > 0,
    (p.documents ?? []).length > 0 || (p.quotes ?? []).length > 0 || (p.korpus ?? []).length > 0,
    terisi > 0 || (p.outline ?? []).some((o) => o?.done),
    Boolean(adaDataset) || (p.codes ?? []).length > 0,
    terisi >= 2 || (terisi >= 1 && revisi.length > 0 && revisiTerbuka === 0),
    (p.milestones ?? []).some((m) => m?.done) ||
      (p.checklist ?? []).some((c) => c?.done) ||
      (p.admin ?? []).some((a) => a?.done),
  ];
  const aktif = selesai.findIndex((s) => !s);
  return {
    langkah: selesai.map((s, i) => ({ selesai: s, aktif: i === aktif })),
    aktif: aktif === -1 ? null : aktif,
    semuaSelesai: aktif === -1,
  };
}

const LABEL_UJI = {
  deskriptif: "Deskriptif (ringkasan)",
  pearson: "Korelasi Pearson",
  regresi: "Regresi linear",
  "uji-t": "Uji t independen",
  "chi-square": "Chi-square",
  shapiro: "Normalitas (Shapiro-Wilk)",
  levene: "Homogenitas (Levene)",
  reliabilitas: "Reliabilitas & validitas (Cronbach)",
  spearman: "Korelasi Spearman",
  "mann-whitney": "Mann-Whitney U",
  wilcoxon: "Wilcoxon (berpasangan)",
  anova: "ANOVA satu arah",
  "paired-t": "Uji t berpasangan",
  welch: "Uji t Welch (varians beda)",
  "anova-posthoc": "ANOVA + uji lanjutan (Bonferroni)",
};

export const TUJUAN_UJI = [
  { id: "deskriptif", label: "Melihat sebaran/rata-rata data" },
  { id: "asumsi", label: "Mengecek asumsi statistik dulu" },
  { id: "banding2", label: "Membandingkan 2 kelompok" },
  { id: "banding3", label: "Membandingkan 3 kelompok atau lebih" },
  { id: "hubungan", label: "Mencari hubungan antar variabel" },
  { id: "pengaruh", label: "Melihat pengaruh X terhadap Y" },
  { id: "kategori", label: "Melihat hubungan 2 data kategori" },
  { id: "reliabilitas", label: "Menguji kuesioner (alpha/validitas)" },
];

export function labelUji(id) {
  return LABEL_UJI[id] ?? id ?? "";
}

/**
 * Rekomendasi uji statistik untuk pemula. normal/homogen: "ya" | "tidak" | "belum".
 * Mengembalikan {id, label, alasan, cekAsumsi[], alternatif}; id null bila tujuan kosong.
 */
export function rekomendasiUji({ tujuan = "", pasangan = false, normal = "belum", homogen = "belum" } = {}) {
  const hasil = (id, alasan, cekAsumsi = [], alternatif = null) => ({
    id,
    label: id ? labelUji(id) : null,
    alasan,
    cekAsumsi,
    alternatif,
  });

  switch (tujuan) {
    case "deskriptif":
      return hasil("deskriptif", "Ringkasan sebaran data (rata-rata, median, simpangan baku) selalu aman dijadikan langkah pertama.");
    case "asumsi":
      return hasil("shapiro", "Cek normalitas dulu dengan Shapiro-Wilk, lalu homogenitas dengan Levene untuk uji kelompok.", ["levene"]);
    case "banding2":
      if (pasangan) {
        if (normal === "tidak") {
          return hasil("wilcoxon", "Dua pengukuran berpasangan & data tidak normal → Wilcoxon.");
        }
        return hasil(
          "paired-t",
          normal === "ya"
            ? "Dua pengukuran berpasangan & selisih normal → uji t berpasangan."
            : "Dua pengukuran berpasangan. Cek normalitas selisih dulu (Shapiro-Wilk); bila tidak normal pakai Wilcoxon.",
          ["shapiro"],
          "wilcoxon",
        );
      }
      if (normal === "tidak") {
        return hasil("mann-whitney", "Dua kelompok independen & data tidak normal → Mann-Whitney U.");
      }
      if (homogen === "tidak") {
        return hasil(
          "welch",
          "Varians tidak homogen → uji t Welch lebih aman. Cek normalitas dulu (Shapiro-Wilk); alternatif nonparametrik: Mann-Whitney U.",
          ["shapiro"],
          "mann-whitney",
        );
      }
      if (normal === "ya" && homogen === "belum") {
        return hasil("levene", "Normalitas sudah. Cek homogenitas dulu (Levene); bila beda pakai uji t Welch.", ["levene"], "welch");
      }
      if (normal === "belum") {
        return hasil(
          "uji-t",
          "Dua kelompok independen. Cek normalitas (Shapiro-Wilk) dan homogenitas (Levene) dulu; alternatif nonparametrik: Mann-Whitney U.",
          ["shapiro", "levene"],
          "mann-whitney",
        );
      }
      return hasil("uji-t", "Dua kelompok independen, normal & homogen → uji t independen.");
    case "banding3":
      if (normal === "tidak") {
        return hasil(
          "anova-posthoc",
          "Data tidak normal: aplikasi belum menyediakan Kruskal-Wallis. Pertimbangkan transformasi data atau uji nonparametrik di perangkat lain; pakai ANOVA hanya bila asumsi terpenuhi.",
          ["shapiro", "levene"],
        );
      }
      return hasil(
        "anova-posthoc",
        "Tiga kelompok atau lebih → ANOVA satu arah + uji lanjutan Bonferroni setelah cek normalitas & homogenitas.",
        ["shapiro", "levene"],
      );
    case "hubungan":
      if (normal === "tidak") {
        return hasil("spearman", "Hubungan dua variabel dengan data tidak normal/ordinal → Spearman.");
      }
      return hasil(
        "pearson",
        "Hubungan dua variabel numerik → Pearson setelah cek normalitas (Shapiro-Wilk); alternatif: Spearman.",
        ["shapiro"],
        "spearman",
      );
    case "pengaruh":
      return hasil("regresi", "Pengaruh X terhadap Y → regresi linear; cek linearitas dan normalitas residual dengan Shapiro-Wilk.", ["shapiro"]);
    case "kategori":
      return hasil("chi-square", "Hubungan dua variabel kategori → chi-square.");
    case "reliabilitas":
      return hasil("reliabilitas", "Konsistensi butir kuesioner → Cronbach alpha + validitas item-total.");
    default:
      return hasil(null, "Pilih tujuan analisis dulu untuk melihat rekomendasi uji.");
  }
}
