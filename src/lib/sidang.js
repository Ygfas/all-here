const POLA_DEFINISI = /^([^.!?]{4,70}?)\s+(?:adalah|merupakan|yaitu|yakni)\s+([^.!?]{10,})[.!?]?$/i;

const BANK = [
  [
    /variabel|instrumen|kuesioner|observasi|wawancara/i,
    "Apa variabel penelitiannya, bagaimana cara mengukurnya, dan apakah instrumennya sudah diuji validitas serta reliabilitasnya?",
  ],
  [
    /sampel|populasi|responden/i,
    "Bagaimana teknik pengambilan sampel dan berapa jumlahnya, serta mengapa jumlah itu dianggap memadai?",
  ],
  [
    /metode|pendekatan|desain|kuantitatif|kualitatif|survei|eksperimen/i,
    "Mengapa penelitian ini memakai metode atau pendekatan tersebut, dan apa keterbatasannya?",
  ],
  [
    /\buji\b|regresi|korelasi|chi|signifikan|hipotesis|analisis/i,
    "Teknik analisis apa yang dipakai, dan bagaimana asumsi statistiknya diperiksa?",
  ],
  [
    /keterbatasan|batasan|limitasi/i,
    "Apa keterbatasan penelitian ini dan bagaimana pengaruhnya terhadap hasil?",
  ],
  [
    /implikasi|kontribusi|manfaat|saran/i,
    "Apa kontribusi atau implikasi utama penelitian ini?",
  ],
  [
    /hasil|menunjukkan|ditemukan|berpengaruh/i,
    "Bagaimana hasil penelitian ini menjawab rumusan masalah, dan bukti apa yang paling kuat?",
  ],
];

const bersih = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

function pecahKalimat(text) {
  return bersih(text)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/^[-\d.)\s•]+/, "").trim())
    .filter(Boolean);
}

/**
 * Teks chunk PDF → pertanyaan sidang (deterministik, tanpa LLM):
 * definisi "X adalah Y", bank pertanyaan topik, cadangan kalimat terpanjang.
 * items: [{title, page, text}] → [{question, title, page, hint}]
 */
export function pertanyaanSidang(chunks = [], { limit = 10 } = {}) {
  const kalimat = [];
  for (const c of chunks) {
    for (const s of pecahKalimat(c.text)) {
      if (s.length >= 40 && s.length <= 320) kalimat.push({ s, title: c.title, page: c.page });
    }
  }

  const out = [];
  const sudah = new Set();
  const tambah = (question, k) => {
    if (!question || sudah.has(question) || out.length >= limit) return false;
    sudah.add(question);
    out.push({ question, title: k.title, page: k.page, hint: k.s.slice(0, 300) });
    return true;
  };

  let definisi = 0;
  for (const k of kalimat) {
    if (definisi >= 4 || out.length >= limit) break;
    const m = k.s.match(POLA_DEFINISI);
    if (!m) continue;
    const istilah = m[1].trim();
    if (istilah.length < 4 || istilah.split(/\s+/).length > 8) continue;
    if (tambah(`Apa yang dimaksud dengan "${istilah}"?`, k)) definisi++;
  }

  for (const [re, question] of BANK) {
    if (out.length >= limit) break;
    const k = kalimat.find((x) => re.test(x.s));
    if (k) tambah(question, k);
  }

  if (!out.length && kalimat.length) {
    const k = [...kalimat].sort((a, b) => b.s.length - a.s.length)[0];
    tambah(`Jelaskan inti "${k.title}" halaman ${k.page}.`, k);
  }

  return out;
}

/** Daftar pertanyaan bernomor + sumber, siap disalin untuk latihan dengan teman. */
export function formatDaftarPertanyaan(items = []) {
  return items.map((it, i) => `${i + 1}. ${it.question} (${it.title}, hlm. ${it.page})`).join("\n");
}
