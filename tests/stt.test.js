import { describe, it, expect } from "vitest";
import { ekstensiAudio, namaAudioValid, ukuranAudioValid, sttAktif, transkripAudio } from "../src/lib/stt.js";

describe("validasi audio", () => {
  it("ekstensi & nama", () => {
    expect(ekstensiAudio("Wawancara 1.MP3")).toBe("mp3");
    expect(namaAudioValid("rekaman.m4a")).toBe(true);
    expect(namaAudioValid("rekaman.wav")).toBe(true);
    expect(namaAudioValid("rekaman.pdf")).toBe(false);
    expect(namaAudioValid("tanpa-ekstensi")).toBe(false);
  });

  it("ukuran 1 byte–20 MB", () => {
    expect(ukuranAudioValid(1)).toBe(true);
    expect(ukuranAudioValid(20 * 1024 * 1024)).toBe(true);
    expect(ukuranAudioValid(0)).toBe(false);
    expect(ukuranAudioValid(20 * 1024 * 1024 + 1)).toBe(false);
    expect(ukuranAudioValid(1.5)).toBe(false);
  });

  it("sttAktif", () => {
    expect(sttAktif({ STT_API_KEY: "k" })).toBe(true);
    expect(sttAktif({})).toBe(false);
  });
});

describe("transkripAudio", () => {
  const buf = new Uint8Array([1, 2, 3, 4]);

  it("tanpa STT_API_KEY → error 400", async () => {
    const r = await transkripAudio({ nama: "a.mp3", mime: "audio/mpeg", buffer: buf }, { env: {} });
    expect(r).toEqual({ error: "STT_API_KEY belum diisi di .env server.", status: 400 });
  });

  it("kirim ke /audio/transcriptions dengan model, bahasa, auth", async () => {
    let dipanggil = null;
    const fetchImpl = async (url, init) => {
      dipanggil = { url, init };
      return { ok: true, status: 200, json: async () => ({ text: "  halo dunia  " }) };
    };
    const r = await transkripAudio(
      { nama: "wawancara.webm", mime: "audio/webm", buffer: buf, bahasa: "id" },
      { env: { STT_API_KEY: "sk-test", STT_BASE_URL: "https://contoh.id/v1/", STT_MODEL: "whisper-x" }, fetchImpl },
    );
    expect(r).toEqual({ teks: "halo dunia" });
    expect(dipanggil.url).toBe("https://contoh.id/v1/audio/transcriptions");
    expect(dipanggil.init.headers.Authorization).toBe("Bearer sk-test");
    expect(dipanggil.init.body.get("model")).toBe("whisper-x");
    expect(dipanggil.init.body.get("language")).toBe("id");
    expect(dipanggil.init.body.get("file").name).toBe("wawancara.webm");
  });

  it("401 → pesan key ditolak; body tanpa teks → error; fetch throw → error", async () => {
    const env = { STT_API_KEY: "k" };
    const a = await transkripAudio(
      { nama: "a.mp3", buffer: buf },
      { env, fetchImpl: async () => ({ ok: false, status: 401 }) },
    );
    expect(a).toEqual({ error: "STT_API_KEY ditolak provider.", status: 502 });
    const b = await transkripAudio(
      { nama: "a.mp3", buffer: buf },
      { env, fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({}) }) },
    );
    expect(b.error).toMatch(/tidak mengembalikan teks/);
    const c = await transkripAudio(
      { nama: "a.mp3", buffer: buf },
      { env, fetchImpl: async () => { throw new Error("network"); } },
    );
    expect(c.status).toBe(502);
  });

  it("tolak ekstensi/ukuran sebelum memanggil jaringan", async () => {
    let n = 0;
    const fetchImpl = async () => { n++; return { ok: true, json: async () => ({ text: "x" }) }; };
    const env = { STT_API_KEY: "k" };
    expect((await transkripAudio({ nama: "a.pdf", buffer: buf }, { env, fetchImpl })).error).toMatch(/Format audio/);
    expect((await transkripAudio({ nama: "a.mp3", buffer: new Uint8Array(0) }, { env, fetchImpl })).error).toMatch(/ukuran/i);
    expect(n).toBe(0);
  });
});
