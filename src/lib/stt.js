export const AUDIO_MAKS_BYTES = 20 * 1024 * 1024;
export const AUDIO_EKSTENSI = ["mp3", "m4a", "wav", "ogg", "oga", "webm", "mp4", "mpeg", "mpga", "flac", "aac", "opus"];

export function ekstensiAudio(nama) {
  const m = String(nama ?? "").toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : "";
}

export function namaAudioValid(nama) {
  return AUDIO_EKSTENSI.includes(ekstensiAudio(nama));
}

export function ukuranAudioValid(bytes) {
  return Number.isInteger(bytes) && bytes > 0 && bytes <= AUDIO_MAKS_BYTES;
}

export function sttAktif(env = process.env) {
  return Boolean(env.STT_API_KEY);
}

/**
 * Transkripsi audio via endpoint OpenAI-compatible /audio/transcriptions.
 * env: STT_API_KEY (wajib), STT_BASE_URL (default https://api.openai.com/v1), STT_MODEL (default whisper-1).
 */
export async function transkripAudio({ nama, mime, buffer, bahasa = "id" }, { env = process.env, fetchImpl = fetch } = {}) {
  if (!env.STT_API_KEY) return { error: "STT_API_KEY belum diisi di .env server.", status: 400 };
  if (!namaAudioValid(nama)) return { error: "Format audio tidak didukung (mp3, m4a, wav, ogg, webm, mp4, flac, aac, opus).", status: 400 };
  if (!ukuranAudioValid(buffer?.byteLength ?? 0)) return { error: "Ukuran audio harus 1 byte–20 MB.", status: 400 };

  const base = (env.STT_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = env.STT_MODEL || "whisper-1";
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mime || "application/octet-stream" }), nama);
  form.append("model", model);
  form.append("response_format", "json");
  if (bahasa) form.append("language", String(bahasa).slice(0, 8));

  try {
    const res = await fetchImpl(`${base}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.STT_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout(60000),
    });
    if (!res.ok) {
      const pesan = res.status === 401 || res.status === 403 ? "STT_API_KEY ditolak provider." : `Layanan STT gagal (HTTP ${res.status}).`;
      return { error: pesan, status: 502 };
    }
    const data = await res.json().catch(() => null);
    const teks = typeof data?.text === "string" ? data.text.trim() : "";
    if (!teks) return { error: "Provider STT tidak mengembalikan teks.", status: 502 };
    return { teks: teks.slice(0, 200000) };
  } catch (e) {
    const pesan = e?.name === "TimeoutError" || e?.name === "AbortError" ? "Layanan STT timeout." : "Tidak bisa menghubungi layanan STT.";
    return { error: pesan, status: 502 };
  }
}
