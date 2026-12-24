import { describe, it, expect } from "vitest";
import { pertanyaanSidang, formatDaftarPertanyaan } from "../src/lib/sidang.js";

const chunk = (text, extra = {}) => ({ title: "Metode Penelitian", page: 2, text, ...extra });

describe("pertanyaanSidang", () => {
  it("kosong → []", () => {
    expect(pertanyaanSidang([])).toEqual([]);
  });

  it("definisi X adalah Y → pertanyaan apa yang dimaksud", () => {
    const s = "Derajat kebebasannya adalah jumlah baris dikurangi satu dikali jumlah kolom dikurangi satu.";
    expect(pertanyaanSidang([chunk(s)])).toEqual([
      {
        question: 'Apa yang dimaksud dengan "Derajat kebebasannya"?',
        title: "Metode Penelitian",
        page: 2,
        hint: s,
      },
    ]);
  });

  it("kata kunci sampel & metode → bank pertanyaan + petunjuk kalimat", () => {
    const s1 = "Penelitian ini memakai pendekatan kuantitatif dengan desain survei.";
    const s2 = "Sampel terdiri dari enam puluh mahasiswa yang dipilih secara acak sederhana dari tiga program studi.";
    const q = pertanyaanSidang([chunk(`${s1} ${s2}`)]);
    const teks = q.map((x) => x.question);
    expect(teks).toContain("Mengapa penelitian ini memakai metode atau pendekatan tersebut, dan apa keterbatasannya?");
    expect(teks).toContain(
      "Bagaimana teknik pengambilan sampel dan berapa jumlahnya, serta mengapa jumlah itu dianggap memadai?",
    );
    const sampel = q.find((x) => x.question.startsWith("Bagaimana teknik pengambilan sampel"));
    expect(sampel).toMatchObject({ hint: s2, title: "Metode Penelitian", page: 2 });
  });

  it("tanpa kata kunci/definisi → cadangan kalimat terpanjang", () => {
    const s = "Halaman ini hanya berisi daftar pustaka yang dikutip penulis di bagian akhir laporan.";
    const q = pertanyaanSidang([chunk(s)]);
    expect(q).toEqual([
      { question: 'Jelaskan inti "Metode Penelitian" halaman 2.', title: "Metode Penelitian", page: 2, hint: s },
    ]);
  });

  it("hormati limit & dedupe pertanyaan", () => {
    const chunks = [
      chunk("Sampel penelitian berjumlah enam puluh mahasiswa dari tiga program studi yang dipilih acak."),
      chunk("Sampel kedua juga berjumlah enam puluh mahasiswa dari program studi yang sama persis.", { page: 3 }),
    ];
    const q = pertanyaanSidang(chunks, { limit: 2 });
    expect(q.length).toBeLessThanOrEqual(2);
    const qs = q.map((x) => x.question);
    expect(new Set(qs).size).toBe(qs.length);
  });

  it("kalimat terlalu pendek diabaikan", () => {
    expect(pertanyaanSidang([chunk("Ya.")])).toEqual([]);
  });
});

describe("formatDaftarPertanyaan", () => {
  it("bernomor + sumber", () => {
    const items = [
      { question: "Apa itu uji t?", title: "Statistika Dasar", page: 1 },
      { question: "Mengapa survei?", title: "Metode Penelitian", page: 2 },
    ];
    expect(formatDaftarPertanyaan(items)).toBe(
      "1. Apa itu uji t? (Statistika Dasar, hlm. 1)\n2. Mengapa survei? (Metode Penelitian, hlm. 2)",
    );
  });

  it("kosong → string kosong", () => {
    expect(formatDaftarPertanyaan([])).toBe("");
  });
});
