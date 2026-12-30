import { describe, it, expect } from "vitest";
import { ekstrakTeksHalaman, ipPrivat, urlPublik } from "../src/lib/halaman.js";

describe("ipPrivat (guard SSRF)", () => {
  it("IPv4 privat/lokal/metadata → true; publik → false", () => {
    for (const ip of [
      "10.0.0.1",
      "127.0.0.1",
      "169.254.169.254",
      "172.16.0.5",
      "192.168.1.1",
      "0.0.0.0",
      "100.64.0.1",
      "198.18.0.1",
      "224.0.0.1",
    ]) {
      expect(ipPrivat(ip)).toBe(true);
    }
    for (const ip of ["8.8.8.8", "1.1.1.1", "103.28.54.1"]) expect(ipPrivat(ip)).toBe(false);
  });

  it("IPv6 loopback/link-local/ULA → true; publik → false; kosong → true", () => {
    for (const ip of ["::1", "::", "fe80::1", "fd00::1", "fc00::1", "ff02::1", "::ffff:127.0.0.1", "[::1]"]) {
      expect(ipPrivat(ip)).toBe(true);
    }
    expect(ipPrivat("2606:4700::1111")).toBe(false);
    expect(ipPrivat("")).toBe(true);
    expect(ipPrivat(null)).toBe(true);
  });
});

describe("urlPublik", () => {
  it("menerima http/https publik port standar", () => {
    expect(urlPublik("https://contoh.id/artikel/1").ok).toBe(true);
    expect(urlPublik("http://example.com:80/x").ok).toBe(true);
  });

  it("menolak skema lain, kredensial, port aneh, host lokal/IP privat", () => {
    for (const url of [
      "javascript:alert(1)",
      "ftp://contoh.id/a",
      "https://user:pass@contoh.id/a",
      "http://localhost:3000/",
      "http://app.local/",
      "http://intranet/",
      "http://127.0.0.1/",
      "http://10.0.0.2/",
      "http://169.254.169.254/latest/meta-data/",
      "http://[::1]/",
      "https://contoh.id:8080/",
      "bukan url",
    ]) {
      expect(urlPublik(url).ok).toBe(false);
    }
  });
});

describe("ekstrakTeksHalaman", () => {
  const html = `<!doctype html><html><head>
    <title>Judul Tag - Situs</title>
    <meta property="og:title" content="Judul OG &amp; Menarik">
    <meta name="author" content="Dr. Ani">
  </head><body>
    <nav>Beranda | Tentang Kami menu navigasi yang panjang sekali</nav>
    <article>
      <h1>Judul H1</h1>
      <p>Paragraf pertama dengan <strong>penekanan</strong> dan &amp; entitas yang cukup panjang untuk diambil.</p>
      <p>Paragraf kedua juga cukup panjang agar lolos ambang minimal tiga puluh karakter.</p>
      <script>alert("jangan ikut")</script>
    </article>
    <footer>Hak cipta footer yang sangat panjang sekali tidak boleh ikut masuk.</footer>
  </body></html>`;

  it("judul og:title, penulis meta, isi paragraf artikel tanpa nav/script/footer", () => {
    const h = ekstrakTeksHalaman(html, "https://contoh.id/a");
    expect(h.title).toBe("Judul OG & Menarik");
    expect(h.author).toBe("Dr. Ani");
    expect(h.body).toContain("Paragraf pertama dengan penekanan dan & entitas");
    expect(h.body).toContain("Paragraf kedua juga cukup panjang");
    expect(h.body).not.toMatch(/alert|Beranda|Hak cipta/);
    expect(h.body.split("\n\n")).toHaveLength(2);
  });

  it("fallback judul: <title> → <h1> → host", () => {
    const tanpaOg = html.replace(/<meta property="og:title"[^>]*>/, "");
    expect(ekstrakTeksHalaman(tanpaOg, "https://contoh.id/a").title).toBe("Judul Tag - Situs");
    const tanpaTitle = "<html><body><main><h1>Judul H1 Saja</h1><p>Isi paragraf yang cukup panjang untuk diambil oleh parser.</p></main></body></html>";
    expect(ekstrakTeksHalaman(tanpaTitle, "https://contoh.id/a").title).toBe("Judul H1 Saja");
    const kosong = "<html><body></body></html>";
    expect(ekstrakTeksHalaman(kosong, "https://www.contoh.id/a").title).toBe("contoh.id");
  });

  it("fallback meta description bila tidak ada paragraf", () => {
    const h = ekstrakTeksHalaman(
      '<html><head><meta name="description" content="Deskripsi halaman yang cukup panjang untuk menjadi isi artikel."></head><body><div>pendek</div></body></html>',
      "https://contoh.id/a",
    );
    expect(h.body).toMatch(/^Deskripsi halaman/);
  });

  it("memilih <main> saat tidak ada <article>, dan memotong isi > 20.000 karakter", () => {
    const panjang = "a".repeat(25000);
    const h = ekstrakTeksHalaman(
      `<html><body><nav>menu navigasi yang panjang sekali</nav><main><p>${panjang}</p></main></body></html>`,
      "https://contoh.id/a",
    );
    expect(h.body.length).toBeLessThanOrEqual(20000);
    expect(h.body).not.toMatch(/menu navigasi/);
  });

  it("tidak error untuk input kosong/null", () => {
    expect(() => ekstrakTeksHalaman(null, "")).not.toThrow();
    expect(ekstrakTeksHalaman(null, "").body).toBe("");
  });
});
