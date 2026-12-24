"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDaftarPertanyaan } from "@/lib/sidang.js";
import { copyText } from "@/lib/local.js";
import { GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";

export default function SidangPanel({ projectId, hasPdf }) {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [jawaban, setJawaban] = useState({});

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(`at:sidang:${projectId}`) || "{}");
      setJawaban(v && typeof v === "object" ? v : {});
    } catch {
      setJawaban({});
    }
  }, [projectId]);

  function simpanJawaban(pertanyaan, teks) {
    setJawaban((prev) => {
      const next = { ...prev, [pertanyaan]: teks };
      try {
        localStorage.setItem(`at:sidang:${projectId}`, JSON.stringify(next));
      } catch {
        // abaikan quota penuh; jawaban tetap di memori
      }
      return next;
    });
  }

  const muat = useCallback(async () => {
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/sidang`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setItems([]);
        if (res.status !== 400) setErr(data.error || "Gagal membuat pertanyaan.");
        return;
      }
      setItems(data.questions ?? []);
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (hasPdf) muat();
  }, [hasPdf, muat]);

  async function salin() {
    const ok = await copyText(formatDaftarPertanyaan(items ?? []));
    setNote(ok ? "Daftar pertanyaan tersalin." : "Gagal menyalin daftar pertanyaan.");
    setTimeout(() => setNote(""), 2500);
  }

  return (
    <GlassCard className="lg:col-span-2">
      <PanelTitle hint="Pertanyaan dibuat dari kalimat PDF yang diunggah. Tulis jawaban latihanmu (tersimpan di browser ini), lalu buka petunjuk untuk membandingkan dengan kalimat sumbernya.">
        Latihan sidang
      </PanelTitle>

      {!hasPdf ? (
        <p className="text-sm text-slate-600">Unggah PDF dulu di panel Berkas supaya bisa dibuat pertanyaan sidang.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <NeuButton onClick={muat} disabled={busy}>
              {busy ? "Menyusun…" : "Buat ulang pertanyaan"}
            </NeuButton>
            {items && items.length > 0 && <NeuButton onClick={salin}>Salin daftar pertanyaan</NeuButton>}
          </div>

          {note && (
            <div className="mt-3">
              <Notice tone="info">{note}</Notice>
            </div>
          )}
          {err && (
            <div className="mt-3">
              <Notice>{err}</Notice>
            </div>
          )}

          <ol className="mt-4 space-y-2">
            {(items ?? []).map((it, i) => (
              <li key={`${i}-${it.question}`} className="neu p-3">
                <p className="text-sm font-medium text-slate-800">
                  {i + 1}. {it.question}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {it.title} · hlm. {it.page}
                </p>
                <label className="mt-2 block text-xs font-semibold text-slate-600">
                  Jawaban latihanmu
                  <textarea
                    value={jawaban[it.question] ?? ""}
                    onChange={(e) => simpanJawaban(it.question, e.target.value)}
                    rows={3}
                    maxLength={2000}
                    aria-label={`Jawaban latihan ${i + 1}`}
                    placeholder="Tulis jawabanmu dulu sebelum melihat petunjuk…"
                    className="field mt-1 w-full px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400"
                  />
                </label>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-semibold text-indigo-600">Lihat petunjuk</summary>
                  <p className="mt-1 border-l-2 border-indigo-300 pl-2 text-xs leading-relaxed text-slate-600">
                    {it.hint}
                  </p>
                </details>
              </li>
            ))}
            {items && !items.length && (
              <li className="text-sm text-slate-500">Belum ada pertanyaan yang bisa dibuat dari PDF ini.</li>
            )}
            {!items && busy && <li className="text-sm text-slate-500">Menyusun pertanyaan…</li>}
          </ol>
        </>
      )}
    </GlassCard>
  );
}
