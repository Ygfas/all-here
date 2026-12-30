import { describe, it, expect } from "vitest";
import { cariReferensi, petakanCrossref, petakanOpenAlex } from "../src/lib/referensi.js";

const workOpenAlex = {
  id: "https://openalex.org/W123",
  title: "<i>Pengaruh</i> Jam Belajar terhadap Nilai",
  publication_year: 2023,
  doi: "https://doi.org/10.1234/contoh.1",
  authorships: [
    { author: { display_name: "Ani Lestari" } },
    { author: { display_name: "Budi Santoso" } },
    { author: { display_name: "Citra Dewi" } },
  ],
  primary_location: { source: { display_name: "Jurnal Pendidikan" } },
};

describe("petakanOpenAlex", () => {
  it("memetakan penulis (maks 2 + dkk.), tahun, judul tanpa tag, sumber, dan URL DOI", () => {
    expect(petakanOpenAlex(workOpenAlex)).toEqual({
      author: "Ani Lestari, Budi Santoso dkk.",
      year: 2023,
      title: "Pengaruh Jam Belajar terhadap Nilai",
      source: "Jurnal Pendidikan",
      page: null,
      url: "https://doi.org/10.1234/contoh.1",
    });
  });

  it("tanpa DOI memakai URL OpenAlex; tanpa penulis/tahun/title → null", () => {
    const h = petakanOpenAlex({ ...workOpenAlex, doi: null });
    expect(h.url).toBe("https://openalex.org/W123");
    expect(petakanOpenAlex({ ...workOpenAlex, authorships: [] })).toBeNull();
    expect(petakanOpenAlex({ ...workOpenAlex, title: "" })).toBeNull();
    expect(petakanOpenAlex({ ...workOpenAlex, publication_year: null })).toBeNull();
    expect(petakanOpenAlex(null)).toBeNull();
  });
});

describe("petakanCrossref", () => {
  const item = {
    title: ["Pengaruh Metode Expository Learning"],
    author: [{ given: "Jam", family: "Jamilah" }],
    issued: { "date-parts": [[2025, 1, 1]] },
    "container-title": ["Syntax Idea"],
    DOI: "10.46799/syntaxidea.v7i4.12839",
    URL: "https://doi.org/10.46799/syntaxidea.v7i4.12839",
  };

  it("memetakan item Crossref ke bentuk referensi", () => {
    expect(petakanCrossref(item)).toEqual({
      author: "Jam Jamilah",
      year: 2025,
      title: "Pengaruh Metode Expository Learning",
      source: "Syntax Idea",
      page: null,
      url: "https://doi.org/10.46799/syntaxidea.v7i4.12839",
    });
  });

  it("fallback tahun published/created, URL non-DOI, dan item tak lengkap → null", () => {
    const h = petakanCrossref({
      ...item,
      DOI: "",
      issued: undefined,
      published: { "date-parts": [[2021]] },
    });
    expect(h.year).toBe(2021);
    expect(h.url).toBe("https://doi.org/10.46799/syntaxidea.v7i4.12839");
    expect(petakanCrossref({ ...item, author: [] })).toBeNull();
    expect(petakanCrossref({ ...item, title: [] })).toBeNull();
    expect(petakanCrossref(null)).toBeNull();
  });
});

describe("cariReferensi", () => {
  const jsonOk = (data) => ({ ok: true, json: async () => data });

  it("memakai OpenAlex lebih dulu dan membatasi jumlah hasil", async () => {
    let urlDipanggil = "";
    const hasil = await cariReferensi("jam belajar", {
      limit: 50,
      fetchImpl: async (url) => {
        urlDipanggil = url;
        return jsonOk({ results: [{ ...workOpenAlex }, { ...workOpenAlex, title: "Judul lain", id: "https://openalex.org/W9", doi: null }] });
      },
    });
    expect(hasil.sumber).toBe("openalex");
    expect(hasil.hasil).toHaveLength(2);
    expect(urlDipanggil).toContain("api.openalex.org/works?search=jam%20belajar");
    expect(urlDipanggil).toContain("per-page=10");
  });

  it("fallback ke Crossref saat OpenAlex gagal", async () => {
    const urlDipanggil = [];
    const hasil = await cariReferensi("skripsi", {
      fetchImpl: async (url) => {
        urlDipanggil.push(url);
        if (url.includes("openalex")) throw new Error("down");
        return jsonOk({
          message: {
            items: [
              {
                title: ["Judul Crossref"],
                author: [{ given: "Siti", family: "Aminah" }],
                issued: { "date-parts": [[2022]] },
                "container-title": ["Jurnal A"],
                DOI: "10.1/abc",
              },
            ],
          },
        });
      },
    });
    expect(urlDipanggil).toHaveLength(2);
    expect(hasil.sumber).toBe("crossref");
    expect(hasil.hasil[0]).toMatchObject({ author: "Siti Aminah", year: 2022, title: "Judul Crossref" });
  });

  it("error bila kedua layanan gagal, dan validasi kata kunci pendek", async () => {
    const gagal = await cariReferensi("skripsi", {
      fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    });
    expect(gagal.error).toMatch(/tidak merespons/);
    const pendek = await cariReferensi("a");
    expect(pendek.error).toMatch(/minimal 2/);
  });
});
