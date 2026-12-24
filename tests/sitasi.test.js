import { describe, it, expect } from "vitest";
import { namaPertama, ekstrakSitasi, cekKonsistensi } from "../src/lib/sitasi.js";

const chunk = (text, extra = {}) => ({ title: "Metode Penelitian", page: 1, text, ...extra });

describe("namaPertama", () => {
  it("mengambil nama keluarga pertama", () => {
    expect(namaPertama("Creswell, J. W.")).toBe("creswell");
    expect(namaPertama("Sugiyono")).toBe("sugiyono");
    expect(namaPertama("Creswell & Creswell")).toBe("creswell");
    expect(namaPertama("Ramadhan et al.")).toBe("ramadhan");
    expect(namaPertama("A dan B")).toBe("a");
    expect(namaPertama("")).toBe("");
  });
});

describe("ekstrakSitasi", () => {
  it("kurung, narasi, multi, hlm., et al.; pola lain diabaikan", () => {
    const text =
      "Menurut Sugiyono (2020), sampel dipilih acak. " +
      "Hasil serupa dilaporkan (Creswell & Creswell, 2018, hlm. 45). " +
      "Beberapa studi lain (Ramadhan et al., 2021; Gunawan, 2019) sepakat. " +
      "Tahun 2020 (2020) bukan sitasi. Lihat (lihat Sugiyono, 2020) juga bukan.";
    const s = ekstrakSitasi([chunk(text)]);
    expect(s.map((x) => `${x.author}|${x.year}`)).toEqual([
      "Creswell & Creswell|2018",
      "Ramadhan et al.|2021",
      "Gunawan|2019",
      "Sugiyono|2020",
    ]);
    expect(s[0]).toMatchObject({ title: "Metode Penelitian", page: 1 });
  });

  it("teks kosong → []", () => {
    expect(ekstrakSitasi([])).toEqual([]);
  });
});

describe("cekKonsistensi", () => {
  const quotes = [
    { author: "Sugiyono", year: 2020, title: "Metode Penelitian Kuantitatif" },
    { author: "Creswell, J. W.", year: 2018, title: "Research Design" },
  ];

  it("cocok + tanpa entri (dihitung & dedupe sumber)", () => {
    const chunks = [
      chunk("Menurut Sugiyono (2020), sampel dipilih acak. Juga (Gunawan, 2019) dan (Gunawan, 2019, hlm. 3).", {
        page: 1,
      }),
      chunk("Desain memakai (Creswell & Creswell, 2018).", { page: 2 }),
    ];
    const r = cekKonsistensi(chunks, quotes);
    expect(r.jumlahSitasi).toBe(4);
    expect(r.tanpaEntri).toEqual([
      { author: "Gunawan", year: 2019, jumlah: 2, sumber: [{ title: "Metode Penelitian", page: 1 }] },
    ]);
    expect(r.takDikutip).toEqual([]);
  });

  it("entri daftar pustaka yang belum dikutip", () => {
    const r = cekKonsistensi([chunk("Menurut Sugiyono (2020), sampel dipilih acak.")], quotes);
    expect(r.tanpaEntri).toEqual([]);
    expect(r.takDikutip).toEqual([{ author: "Creswell, J. W.", year: 2018, title: "Research Design" }]);
  });

  it("tanpa sitasi / daftar kosong", () => {
    const r = cekKonsistensi([], quotes);
    expect(r.jumlahSitasi).toBe(0);
    expect(r.takDikutip.map((x) => x.author)).toEqual(["Creswell, J. W.", "Sugiyono"]);
    expect(cekKonsistensi([chunk("tidak ada sitasi di sini")], [])).toEqual({
      jumlahSitasi: 0,
      tanpaEntri: [],
      takDikutip: [],
    });
  });
});
