import { pipeline } from "@huggingface/transformers";

const MODEL = process.env.EMBED_MODEL || "Xenova/multilingual-e5-small";

let extractor = null;

async function getExtractor() {
  if (!extractor) {
    try {
      extractor = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
    } catch (e) {
      console.warn("model q8 gagal, coba fp32:", e?.message || e);
      extractor = await pipeline("feature-extraction", MODEL, { dtype: "fp32" });
    }
  }
  return extractor;
}

export async function embedPassages(texts) {
  if (!texts.length) return [];
  const out = await (await getExtractor())(texts.map((t) => `passage: ${t}`), {
    pooling: "mean",
    normalize: true,
  });
  return out.tolist();
}

export async function embedQuery(text) {
  const out = await (await getExtractor())([`query: ${text}`], { pooling: "mean", normalize: true });
  return out.tolist()[0];
}
