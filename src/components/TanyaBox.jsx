"use client";

import { useState } from "react";
import { pilihUji, routeQuestion } from "@/lib/router.js";
import { runSpec } from "@/lib/run.js";
import HasilUji from "./HasilUji.jsx";
import { Badge, GlassCard, Notice, PrimaryButton } from "./ui.jsx";

function judulSpec(spec) {
  if (spec.test === "pearson") return `Korelasi Pearson · ${spec.x} dan ${spec.y}`;
  if (spec.test === "regresi") return `Regresi linear · ${spec.y} dari ${spec.x}`;
  if (spec.test === "uji-t") return `Uji t independen · ${spec.value} menurut ${spec.group}`;
  if (spec.test === "chi-square") return `Chi-square · ${spec.a} dan ${spec.b}`;
  if (spec.test === "deskriptif") return "Ringkasan deskriptif";
  return "";
}

export default function TanyaBox({ projectId, dataset, className = "" }) {
  const [q, setQ] = useState("");
  const [manual, setManual] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null);

  const hasDataset = Boolean(dataset);
  const autoMode = routeQuestion(q || "x", { hasDataset, manual });

  async function tanya(e) {
    e.preventDefault();
    const question = q.trim();
    if (question.length < 3) {
      setErr("Tulis pertanyaan dulu, minimal 3 karakter.");
      return;
    }
    setErr("");
    setResult(null);
    setBusy(true);
    const mode = routeQuestion(question, { hasDataset, manual });
    try {
      if (mode === "data") {
        const spec = pilihUji(question, dataset.columns, dataset.rows);
        if (!spec) {
          setResult({
            mode: "data",
            notice:
              "Pertanyaan ini belum pas dengan uji otomatis. Pilih ujinya sendiri di panel Data, atau sebut nama kolom dan ujinya (mis. \"korelasi jam_belajar dan nilai\").",
          });
        } else {
          setResult({ mode: "data", judul: judulSpec(spec), hasil: runSpec(spec, dataset.rows, dataset.columns) });
        }
        return;
      }
      const res = await fetch(`/api/projects/${projectId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mencari di dokumen.");
        return;
      }
      setResult({ mode: "docs", answer: data.answer, citations: data.citations || [] });
    } catch (ex) {
      setErr(ex?.message && !String(ex.message).includes("fetch") ? ex.message : "Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassCard className={className}>
      <form onSubmit={tanya}>
        <label htmlFor="tanya" className="block text-base font-bold text-slate-900">
          Tanya
        </label>
        <p className="mt-1 text-sm text-slate-600">
          Tanyakan isi bahanmu, atau minta hitungan dari data yang sudah diunggah. Contoh:{" "}
          <em>“metode apa yang dipakai paper ini?”</em> atau <em>“korelasi jam_belajar dan nilai”</em>.
        </p>

        <textarea
          id="tanya"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          rows={2}
          maxLength={500}
          placeholder="Tulis pertanyaanmu di sini…"
          className="field mt-3 w-full resize-y px-4 py-3 text-base text-slate-900 placeholder:text-slate-400"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {hasDataset ? (
              <>
                <span className="text-xs text-slate-500">Jawab dari:</span>
                {[
                  [null, "Otomatis"],
                  ["docs", "Literatur"],
                  ["data", "Data"],
                ].map(([v, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setManual(v)}
                    aria-pressed={manual === v}
                    className={`chip transition ${
                      manual === v
                        ? "bg-indigo-600 text-white"
                        : "bg-white/70 text-slate-600 ring-1 ring-slate-200 hover:bg-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {manual === null && (
                  <Badge tone="cyan">otomatis: {autoMode === "data" ? "Data" : "Literatur"}</Badge>
                )}
              </>
            ) : (
              <span className="text-xs text-slate-500">Jawaban diambil dari dokumen yang diunggah (dengan kutipan halaman).</span>
            )}
          </div>

          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "Mencari…" : "Tanya"}
          </PrimaryButton>
        </div>
      </form>

      {err && (
        <div className="mt-4">
          <Notice>{err}</Notice>
        </div>
      )}

      <div aria-live="polite" className="mt-4">
        {result?.mode === "docs" && (
          <div className="space-y-3">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">{result.answer}</p>
            {result.citations.length > 0 && (
              <ul className="space-y-2">
                {result.citations.map((c) => (
                  <li key={c.n} className="neu p-3">
                    <p className="text-sm font-semibold text-slate-800">
                      [{c.n}] {c.title} <span className="font-normal text-slate-500">· hal. {c.page}</span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{c.snippet}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {result?.mode === "data" && result.notice && <Notice tone="info">{result.notice}</Notice>}

        {result?.mode === "data" && result.hasil && (
          <div>
            <Badge tone="cyan">Dihitung di browser · {result.judul}</Badge>
            <HasilUji hasil={result.hasil} />
          </div>
        )}
      </div>
    </GlassCard>
  );
}
