import { cekKonsistensi } from "./sitasi.js";

const LABEL_BAB = { bab1: "Bab 1", bab2: "Bab 2", bab3: "Bab 3", bab4: "Bab 4", bab5: "Bab 5" };
const BAB_BAWAAN = ["bab1", "bab2", "bab3", "bab4", "bab5"];

// Sitasi sederhana: (Penulis, 2020), Penulis (2020), atau [1].
const RE_SITASI =
  /\([^()]{1,120}(?:19|20)\d{2}[^()]{0,20}\)|\b[A-Z][\p{L}'’.-]+(?:\s+(?:&|dan|and)\s+[A-Z][\p{L}'’.-]+)?(?:\s+et\s+al\.?)?\s*\((?:19|20)\d{2}[a-z]?\)|\[\d{1,3}\]/u;
const RE_KLAIM =
  /\b(menunjukkan|menyatakan|membuktikan|terbukti|berpengaruh|mempengaruhi|memengaruhi|meningkatkan|menurunkan|menyebabkan|disebabkan|berdampak|berhubungan|berkorelasi|signifikan|efektif|dominan)\b/i;
const RE_KAUSAL =
  /\b(menyebabkan|disebabkan|berdampak|berpengaruh|mempengaruhi|memengaruhi|akibat dari|karena(?!\s+itu))\b/i;

const KATA_LEMAH = [
  { re: /\b(sangat|amat)\b/gi, saran: "Ganti dengan ukuran spesifik (persentase, skor, selisih)." },
  { re: /\b(jelas(?:lah)?|tentu(?:nya|lah)?|pasti(?:lah)?)\b/gi, saran: "Tunjukkan bukti/data, bukan sekadar penegasan." },
  {
    re: /\b(selalu|tidak pernah|semua orang|seluruh)\b/gi,
    saran: "Klaim mutlak mudah dibantah; batasi dengan data atau kata “cenderung”.",
  },
  { re: /\b(menurut saya|saya rasa|saya pikir)\b/gi, saran: "Ganti opini pribadi dengan rujukan atau data." },
  { re: /\b(banyak orang|kebanyakan orang)\b/gi, saran: "Sebut sumber/angka, jangan generalisasi." },
];

const potong = (s, n = 180) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
};

function pecahParagraf(body) {
  return String(body ?? "")
    .replace(/\r\n?/g, "\n")
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function pecahKalimat(body) {
  return pecahParagraf(body)
    .flatMap((p) => p.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length >= 30);
}

const hitungKata = (s) => String(s ?? "").split(/\s+/).filter(Boolean).length;

/**
 * Analisis kritis heuristik naskah (tanpa LLM): klaim tanpa sitasi, klaim sebab-akibat
 * tanpa bukti, kata lemah, paragraf panjang, bab kosong, dan sitasi yang tidak sinkron
 * dengan daftar pustaka. Hasil bersifat indikatif — selalu saran, bukan vonis.
 */
export function analisisKritis({ naskah = [], quotes = [], chapters } = {}) {
  const daftarBab = Array.isArray(chapters) && chapters.length ? chapters : BAB_BAWAAN;
  const isiBab = new Map();
  let totalKata = 0;

  for (const row of Array.isArray(naskah) ? naskah : []) {
    const chapter = String(row?.chapter ?? "");
    const body = String(row?.body ?? "");
    if (!chapter || !body.trim()) continue;
    isiBab.set(chapter, (isiBab.get(chapter) ?? "") + body);
    totalKata += hitungKata(body);
  }

  const klaim = [];
  const kausal = [];
  const paragrafPanjang = [];
  const kataLemahContoh = [];
  let kataLemah = 0;
  const teksSemua = [];

  for (const [chapter, body] of isiBab.entries()) {
    const label = LABEL_BAB[chapter] ?? chapter;
    teksSemua.push(body);

    for (const p of pecahParagraf(body)) {
      if (hitungKata(p) > 200) paragrafPanjang.push({ chapter: label, teks: potong(p, 120) });
    }

    for (const kal of pecahKalimat(body)) {
      const adaSitasi = RE_SITASI.test(kal);
      const klaimSentence = RE_KLAIM.test(kal);
      if (klaimSentence && !adaSitasi) {
        klaim.push({ chapter: label, teks: potong(kal) });
      } else if (!klaimSentence && !adaSitasi && !/\d/.test(kal) && RE_KAUSAL.test(kal)) {
        kausal.push({ chapter: label, teks: potong(kal) });
      }

      let adaLemah = false;
      for (const k of KATA_LEMAH) {
        const m = kal.match(k.re);
        if (m) {
          kataLemah += m.length;
          adaLemah = true;
        }
      }
      if (adaLemah) kataLemahContoh.push({ chapter: label, teks: potong(kal) });
    }
  }

  const babKosong = daftarBab.filter((c) => !String(isiBab.get(c) ?? "").trim());

  let tanpaEntri = [];
  let takDikutip = [];
  if (teksSemua.length) {
    const cek = cekKonsistensi([{ title: "Naskah", text: teksSemua.join("\n\n") }], Array.isArray(quotes) ? quotes : []);
    tanpaEntri = cek.tanpaEntri;
    takDikutip = cek.takDikutip;
  }

  if (totalKata === 0) {
    return {
      skor: 0,
      totalKata: 0,
      temuan: [
        {
          kode: "bab-kosong",
          level: "sedang",
          judul: "Naskah belum diisi",
          saran: "Tulis draf di tab Naskah. Setelah ada isinya, pemeriksaan ini akan menyorot klaim tanpa sitasi dan kata yang lemah.",
          jumlah: babKosong.length,
          contoh: babKosong.slice(0, 5).map((c) => ({ chapter: LABEL_BAB[c] ?? c, teks: "Belum ada isi" })),
        },
      ],
      ringkas: {
        klaimTanpaSitasi: 0,
        kausalTanpaBukti: 0,
        kataLemah: 0,
        paragrafPanjang: 0,
        babKosong,
        tanpaEntri: 0,
        takDikutip: 0,
      },
    };
  }

  let skor = 100;
  skor -= Math.min(40, klaim.length * 8);
  skor -= Math.min(18, kausal.length * 6);
  skor -= Math.min(12, kataLemah * 2);
  skor -= Math.min(9, paragrafPanjang.length * 3);
  skor -= Math.min(20, babKosong.length * 5);
  skor -= Math.min(8, tanpaEntri.length * 4);

  const temuan = [];
  if (klaim.length) {
    temuan.push({
      kode: "klaim-tanpa-sitasi",
      level: "tinggi",
      judul: "Klaim tanpa sitasi",
      saran: "Tambahkan rujukan (Penulis, Tahun) pada kalimat yang menyatakan hasil, pengaruh, atau hubungan.",
      jumlah: klaim.length,
      contoh: klaim.slice(0, 5),
    });
  }
  if (kausal.length) {
    temuan.push({
      kode: "kausal-tanpa-bukti",
      level: "tinggi",
      judul: "Klaim sebab-akibat tanpa angka/sitasi",
      saran: "Dukung klaim sebab-akibat dengan data, angka, atau sitasi penelitian sebelumnya.",
      jumlah: kausal.length,
      contoh: kausal.slice(0, 5),
    });
  }
  if (tanpaEntri.length) {
    temuan.push({
      kode: "sitasi-tanpa-entri",
      level: "tinggi",
      judul: "Sitasi di naskah belum ada di daftar pustaka",
      saran: "Tambahkan entri di tab Kutipan atau perbaiki penulisan sitasi agar cocok dengan daftar pustaka.",
      jumlah: tanpaEntri.length,
      contoh: tanpaEntri.slice(0, 5).map((x) => ({ chapter: "Sitasi", teks: `${x.author} (${x.year})` })),
    });
  }
  if (kataLemah) {
    temuan.push({
      kode: "kata-lemah",
      level: "sedang",
      judul: "Kata lemah / klaim berlebihan",
      saran: "Ganti kata seperti “sangat”, “jelas”, “selalu”, atau “menurut saya” dengan angka, bukti, atau rujukan.",
      jumlah: kataLemah,
      contoh: kataLemahContoh.slice(0, 5),
    });
  }
  if (paragrafPanjang.length) {
    temuan.push({
      kode: "paragraf-panjang",
      level: "rendah",
      judul: "Paragraf terlalu panjang",
      saran: "Pecah paragraf di atas 200 kata menjadi beberapa paragraf agar mudah dibaca penguji.",
      jumlah: paragrafPanjang.length,
      contoh: paragrafPanjang.slice(0, 3),
    });
  }
  if (babKosong.length) {
    temuan.push({
      kode: "bab-kosong",
      level: "sedang",
      judul: "Bab belum diisi",
      saran: "Lengkapi bab yang masih kosong atau sesuaikan outline di tab Alur bila memang tidak diperlukan.",
      jumlah: babKosong.length,
      contoh: babKosong.slice(0, 5).map((c) => ({ chapter: LABEL_BAB[c] ?? c, teks: "Belum ada isi" })),
    });
  }
  if (takDikutip.length) {
    temuan.push({
      kode: "referensi-tak-dikutip",
      level: "rendah",
      judul: "Referensi belum dikutip di naskah",
      saran: "Kutip referensi ini di naskah atau keluarkan dari daftar pustaka bila tidak dipakai.",
      jumlah: takDikutip.length,
      contoh: takDikutip.slice(0, 5).map((q) => ({
        chapter: "Referensi",
        teks: `${q.author} (${q.year}) — ${potong(q.title, 80)}`,
      })),
    });
  }

  return {
    skor: Math.max(0, Math.round(skor)),
    totalKata,
    temuan,
    ringkas: {
      klaimTanpaSitasi: klaim.length,
      kausalTanpaBukti: kausal.length,
      kataLemah,
      paragrafPanjang: paragrafPanjang.length,
      babKosong,
      tanpaEntri: tanpaEntri.length,
      takDikutip: takDikutip.length,
    },
  };
}
