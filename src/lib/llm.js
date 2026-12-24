function parse(content, max) {
  const raw = String(content).replace(/```(?:json)?/g, "");
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  let obj;
  try {
    obj = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  const answer = typeof obj?.answer === "string" ? obj.answer.trim() : "";
  if (!answer || answer.length > 2000) return null;
  const used = Array.isArray(obj?.used)
    ? obj.used.filter((n) => Number.isInteger(n) && n >= 1 && n <= max)
    : [];
  if (!used.length) return null;
  return { answer, used: [...new Set(used)] };
}

/** LLM OpenAI-compatible perangkai jawaban; null kalau tanpa key atau gagal (pemanggil pakai kutipan). */
export async function synthesize(question, passages, { env = process.env, fetchImpl = fetch } = {}) {
  if (!env.LLM_API_KEY) return null;
  const base = (env.LLM_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/+$/, "");
  const model = env.LLM_MODEL || "openai/gpt-4o-mini";
  const numbered = passages.map((p, i) => `[${i + 1}] ${p}`).join("\n\n");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetchImpl(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.LLM_API_KEY}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              'Jawab pertanyaan HANYA berdasarkan passage bernomor yang diberikan. Balas HANYA JSON: {"answer":"...","used":[nomor passage yang dipakai]}. Pakai bahasa yang sama dengan pertanyaan. Kalau passage tidak cukup, bilang terus terang dan kosongkan used.',
          },
          { role: "user", content: `Pertanyaan: ${question}\n\nPassage:\n${numbered}` },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return parse(data?.choices?.[0]?.message?.content ?? "", passages.length);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const AKSI_ASISTEN = {
  parafrase: "Parafrase teks berikut dengan bahasa Indonesia akademik yang jelas dan tidak mengubah makna. Balas hanya hasil parafrasenya.",
  ringkas: "Ringkas teks berikut menjadi 3–6 poin utama berbahasa Indonesia. Balas hanya poin-poinnya.",
  "pertanyaan-sidang": "Buat 5 pertanyaan sidang skripsi yang menantang tetapi wajar berdasarkan teks berikut, masing-masing dengan petunjuk jawaban singkat. Balas dalam bahasa Indonesia.",
  "cek-argumen": "Periksa argumen teks berikut: sebutkan klaim lemah, lompatan logika, atau bagian yang perlu bukti/referensi lebih kuat, dalam bahasa Indonesia dan tanpa mengarang sumber.",
};

/** Asisten teks umum (parafrase/ringkas/pertanyaan sidang/cek argumen). null kalau tanpa key/gagal. */
export async function asistenTeks(aksi, teks, { env = process.env, fetchImpl = fetch } = {}) {
  if (!env.LLM_API_KEY || !AKSI_ASISTEN[aksi]) return null;
  const base = (env.LLM_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/+$/, "");
  const model = env.LLM_MODEL || "openai/gpt-4o-mini";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetchImpl(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.LLM_API_KEY}` },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: "system", content: `${AKSI_ASISTEN[aksi]} Hasil wajib dicek ulang oleh mahasiswa.` },
          { role: "user", content: String(teks).slice(0, 8000) },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const out = String(data?.choices?.[0]?.message?.content ?? "").trim();
    return out ? out.slice(0, 12000) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
