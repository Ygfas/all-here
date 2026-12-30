import { describe, it, expect } from "vitest";
import { cariVideoYoutube, parseHasilYoutube } from "../src/lib/youtube-cari.js";

const video = (id, title, extra = {}) => ({
  videoRenderer: {
    videoId: id,
    title: { runs: [{ text: title }] },
    ownerText: { runs: [{ text: "Kanal Edu" }] },
    lengthText: { simpleText: "12.30" },
    viewCountText: { simpleText: "100 rb x ditonton" },
    publishedTimeText: { simpleText: "2 thn lalu" },
    detailedMetadataSnippets: [{ snippetText: { runs: [{ text: "Deskripsi video &amp; materi." }] } }],
    ...extra,
  },
});

const htmlDengan = (contents) =>
  `<html><body><script>var ytInitialData = ${JSON.stringify({
    contents: {
      twoColumnSearchResultsRenderer: {
        primaryContents: {
          sectionListRenderer: { contents: [{ itemSectionRenderer: { contents } }] },
        },
      },
    },
  })};</script></body></html>`;

describe("parseHasilYoutube", () => {
  it("mengambil video valid, melewati duplikat/id salah/tanpa judul", () => {
    const html = htmlDengan([
      video("wBbO8cU939k", "Apa Itu Penelitian Kuantitatif?"),
      video("wBbO8cU939k", "Duplikat"),
      video("pendek", "Id salah"),
      { videoRenderer: { videoId: "E7cBcsrtJGE", title: { simpleText: "" } } },
      video("E7cBcsrtJGE", "METODE PENELITIAN {dengan kurung} \"kutipan\""),
      { videoRenderer: { videoId: "tvnJYUpXiCU", title: { runs: [{ text: "Tanpa kanal" }] } } },
    ]);
    const h = parseHasilYoutube(html, 5);
    expect(h).toHaveLength(3);
    expect(h[0]).toMatchObject({
      url: "https://www.youtube.com/watch?v=wBbO8cU939k",
      videoId: "wBbO8cU939k",
      title: "Apa Itu Penelitian Kuantitatif?",
      author: "Kanal Edu",
      durasi: "12.30",
      views: "100 rb x ditonton",
      published: "2 thn lalu",
      deskripsi: "Deskripsi video & materi.",
    });
    expect(h[1].title).toContain("{dengan kurung}");
    expect(h[2]).toMatchObject({ author: null, durasi: null, views: null });
  });

  it("menghormati batas maks dan aman untuk HTML kosong/rusak", () => {
    const html = htmlDengan([video("wBbO8cU939k", "Satu"), video("E7cBcsrtJGE", "Dua")]);
    expect(parseHasilYoutube(html, 1)).toHaveLength(1);
    expect(parseHasilYoutube("<html></html>")).toEqual([]);
    expect(parseHasilYoutube("var ytInitialData = {rusak")).toEqual([]);
    expect(parseHasilYoutube(null)).toEqual([]);
  });
});

describe("cariVideoYoutube", () => {
  it("fetch HTML pencarian dan memetakan hasil", async () => {
    let url = "";
    const hasil = await cariVideoYoutube("metode penelitian", {
      limit: 2,
      fetchImpl: async (u) => {
        url = u;
        return { ok: true, text: async () => htmlDengan([video("wBbO8cU939k", "Satu")]) };
      },
    });
    expect(url).toContain("youtube.com/results?search_query=metode%20penelitian");
    expect(hasil.hasil).toHaveLength(1);
  });

  it("error untuk kata kunci pendek, HTTP gagal, dan exception", async () => {
    expect((await cariVideoYoutube("a")).error).toMatch(/minimal 2/);
    const gagal = await cariVideoYoutube("skripsi", {
      fetchImpl: async () => ({ ok: false, status: 503, text: async () => "" }),
    });
    expect(gagal.error).toMatch(/tidak merespons/);
    const lempar = await cariVideoYoutube("skripsi", {
      fetchImpl: async () => {
        throw new Error("timeout");
      },
    });
    expect(lempar.error).toMatch(/tidak merespons/);
  });
});
