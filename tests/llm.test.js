import { describe, it, expect, vi } from "vitest";
import { synthesize } from "../src/lib/llm.js";

const ok = (content) => ({ ok: true, json: async () => ({ choices: [{ message: { content } }] }) });
const passages = ["Passage satu tentang regresi linear.", "Passage dua tentang uji t.", "Passage tiga tentang chi square."];

describe("synthesize", () => {
  it("tanpa LLM_API_KEY → null dan fetch tidak dipanggil", async () => {
    const fetchImpl = vi.fn();
    expect(await synthesize("apa itu regresi?", passages, { env: {}, fetchImpl })).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("jawaban valid → {answer, used}", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok('{"answer":"Regresi dipakai untuk mengukur pengaruh.","used":[1]}'));
    const r = await synthesize("apa itu regresi?", passages, {
      env: { LLM_API_KEY: "x", LLM_BASE_URL: "https://example.test/v1", LLM_MODEL: "m" },
      fetchImpl,
    });
    expect(r).toEqual({ answer: "Regresi dipakai untuk mengukur pengaruh.", used: [1] });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://example.test/v1/chat/completions",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("nomor passage tidak valid → null", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok('{"answer":"x","used":[9]}'));
    expect(await synthesize("q", passages, { env: { LLM_API_KEY: "x" }, fetchImpl })).toBeNull();
  });

  it("error HTTP / jaringan → null", async () => {
    expect(
      await synthesize("q", passages, { env: { LLM_API_KEY: "x" }, fetchImpl: vi.fn().mockResolvedValue({ ok: false }) }),
    ).toBeNull();
    expect(
      await synthesize("q", passages, { env: { LLM_API_KEY: "x" }, fetchImpl: vi.fn().mockRejectedValue(new Error("timeout")) }),
    ).toBeNull();
  });
});
