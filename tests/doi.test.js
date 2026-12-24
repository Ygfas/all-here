import { describe, it, expect } from "vitest";
import { parseDoi, crossrefKeReferensi } from "../src/lib/doi.js";

describe("parseDoi", () => {
  it("menerima DOI polos, doi: dan https://doi.org", () => {
    expect(parseDoi("10.1000/xyz")).toBe("10.1000/xyz");
    expect(parseDoi("  doi:10.1037/0033-295X.84.2.191 ")).toBe("10.1037/0033-295X.84.2.191");
    expect(parseDoi("https://doi.org/10.1000/xyz")).toBe("10.1000/xyz");
    expect(parseDoi("https://dx.doi.org/10.1000/xyz")).toBe("10.1000/xyz");
  });

  it("tolak yang bukan DOI", () => {
    for (const v of ["", "abc", "10.12/xyz", "10.1000", "10.1000/a b", "https://contoh.id/10.1000/x", null]) {
      expect(parseDoi(v)).toBeNull();
    }
  });
});

describe("crossrefKeReferensi", () => {
  const work = {
    DOI: "10.1000/xyz",
    author: [{ family: "Creswell", given: "J. W." }],
    title: ["Research  Design"],
    "container-title": ["Journal of Testing"],
    page: "12-20",
    issued: { "date-parts": [[2018, 5]] },
  };

  it("map metadata CrossRef ke bentuk referensi", () => {
    expect(crossrefKeReferensi(work)).toEqual({
      text: "",
      author: "Creswell, J. W.",
      year: 2018,
      title: "Research Design",
      source: "Journal of Testing",
      page: "12-20",
      url: "https://doi.org/10.1000/xyz",
      referensi: true,
    });
  });

  it("tanpa container-title → publisher; tanpa author/tahun → null", () => {
    const r = crossrefKeReferensi({ ...work, "container-title": undefined, publisher: "Alfabeta", page: undefined });
    expect(r).toMatchObject({ source: "Alfabeta", page: null });
    expect(crossrefKeReferensi({ ...work, author: [] })).toBeNull();
    expect(crossrefKeReferensi({ ...work, issued: {} })).toBeNull();
    expect(crossrefKeReferensi({ ...work, title: [] })).toBeNull();
    expect(crossrefKeReferensi(null)).toBeNull();
  });

  it("url aneh dari CrossRef ditolak → null", () => {
    const r = crossrefKeReferensi({ ...work, DOI: undefined, URL: "javascript:alert(1)" });
    expect(r.url).toBeNull();
  });
});
