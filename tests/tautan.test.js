import { describe, it, expect } from "vitest";
import { ambilTeksTweet, decodeEntitas, deteksiSource, rapikanKorpusItem } from "../src/lib/tautan.js";

describe("deteksiSource", () => {
  it("YouTube: watch, youtu.be, shorts, live, embed", () => {
    for (const url of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtu.be/dQw4w9WgXcQ",
      "https://m.youtube.com/shorts/abc123XYZ_-",
      "https://www.youtube.com/live/abc12345678",
      "https://www.youtube.com/embed/abc12345678",
    ]) {
      expect(deteksiSource(url)).toBe("youtube");
    }
    expect(deteksiSource("https://www.youtube.com/")).toBeNull();
    expect(deteksiSource("https://www.youtube.com/watch?v=pendek")).toBeNull();
  });

  it("TikTok & X", () => {
    expect(deteksiSource("https://www.tiktok.com/@scout2015/video/6718335390845095173")).toBe("tiktok");
    expect(deteksiSource("https://vm.tiktok.com/ZMabcdef/")).toBe("tiktok");
    expect(deteksiSource("https://x.com/jack/status/20")).toBe("x");
    expect(deteksiSource("https://mobile.twitter.com/i/web/status/20")).toBe("x");
    expect(deteksiSource("https://x.com/jack")).toBeNull();
  });

  it("tolak bukan http(s) dan host lain", () => {
    for (const url of ["javascript:alert(1)", "ftp://youtube.com/watch?v=abcdefgh", "https://contoh.id/a", "", null]) {
      expect(deteksiSource(url)).toBeNull();
    }
  });
});

describe("teks tweet & entitas", () => {
  it("decodeEntitas", () => {
    expect(decodeEntitas("a &amp; b &lt;c&gt; &#39;d&#39; &quot;e&quot;")).toBe("a & b <c> 'd' \"e\"");
    expect(decodeEntitas("&#x27;x&#x27;")).toBe("'x'");
  });

  it("ambilTeksTweet ambil <p> dalam blockquote", () => {
    const html =
      '<blockquote class="twitter-tweet"><p lang="en" dir="ltr">just setting up my twttr &amp; test<br>baris 2</p>&mdash; jack (@jack) <a href="https://twitter.com/jack/status/20">December 21, 2006</a></blockquote>';
    expect(ambilTeksTweet(html)).toBe("just setting up my twttr & test\nbaris 2");
    expect(ambilTeksTweet("<div>tanpa p</div>")).toBe("");
    expect(ambilTeksTweet(null)).toBe("");
  });
});

describe("rapikanKorpusItem", () => {
  it("valid → sumber terdeteksi, field opsional di-trim", () => {
    expect(
      rapikanKorpusItem({
        url: " https://youtu.be/dQw4w9WgXcQ ",
        author: " Rick ",
        title: " Never Gonna ",
        body: " lirik ",
      }),
    ).toEqual({
      url: "https://youtu.be/dQw4w9WgXcQ",
      source: "youtube",
      author: "Rick",
      title: "Never Gonna",
      body: "lirik",
    });
  });

  it("source manual boleh untuk url http(s) apa pun; source asing → pakai deteksi", () => {
    expect(rapikanKorpusItem({ url: "https://contoh.id/a", source: "manual" }).source).toBe("manual");
    expect(rapikanKorpusItem({ url: "https://x.com/jack/status/20", source: "asing" }).source).toBe("x");
    expect(rapikanKorpusItem({ url: "https://contoh.id/a" }).error).toMatch(/YouTube/);
  });

  it("tolak input tidak valid", () => {
    expect(rapikanKorpusItem({ url: "javascript:alert(1)" }).error).toMatch(/http/);
    expect(rapikanKorpusItem({ url: "" }).error).toMatch(/Tautan wajib/);
    expect(rapikanKorpusItem({ url: "https://youtu.be/dQw4w9WgXcQ", body: "x".repeat(20001) }).error).toMatch(/20.000/);
    expect(rapikanKorpusItem({ url: "https://youtu.be/dQw4w9WgXcQ", title: "x".repeat(201) }).error).toMatch(/Judul/);
    expect(rapikanKorpusItem({ url: "https://youtu.be/dQw4w9WgXcQ", author: "x".repeat(121) }).error).toMatch(/Penulis/);
    expect(rapikanKorpusItem({ url: "x".repeat(501), source: "manual" }).error).toMatch(/Tautan/);
  });
});
