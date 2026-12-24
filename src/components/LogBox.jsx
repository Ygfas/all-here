"use client";

import { useState } from "react";
import { ringkasLog } from "@/lib/log.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";

export default function LogBox({ projectId, logs, editKey, onChanged, className = "" }) {
  const [words, setWords] = useState("");
  const [minutes, setMinutes] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const r = ringkasLog(logs);
  const maks = Math.max(1, ...r.deret.map((d) => d.words));

  async function simpan(e) {
    e.preventDefault();
    setErr("");
    const w = Number(words);
    if (!Number.isInteger(w) || w < 0) {
      setErr("Isi jumlah kata hari ini (angka 0 ke atas).");
      return;
    }
    const m = minutes === "" ? 0 : Number(minutes);
    if (!Number.isInteger(m) || m < 0) {
      setErr("Menit harus angka 0 ke atas.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, words: w, minutes: m }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan log menulis.");
        return;
      }
      setWords("");
      setMinutes("");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassCard className={className}>
      <PanelTitle hint="Catat jumlah kata yang ditulis hari ini (WIB). Streak dan grafik 14 hari terakhir membantu menjaga ritme.">
        Log menulis
      </PanelTitle>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={r.hariIni.words > 0 ? "green" : "slate"}>Hari ini: {r.hariIni.words} kata</Badge>
        <Badge tone={r.streak > 0 ? "amber" : "slate"}>Streak {r.streak} hari</Badge>
        <Badge>14 hari: {r.total} kata</Badge>
      </div>

      {editKey ? (
        <form onSubmit={simpan} className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-xs text-slate-500">
            Jumlah kata hari ini
            <input
              value={words}
              onChange={(e) => setWords(e.target.value)}
              inputMode="numeric"
              aria-label="Jumlah kata hari ini"
              placeholder="mis. 300"
              className="field mt-1 block w-28 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
          </label>
          <label className="text-xs text-slate-500">
            Menit (opsional)
            <input
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              inputMode="numeric"
              aria-label="Menit menulis"
              placeholder="mis. 45"
              className="field mt-1 block w-24 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
          </label>
          <NeuButton type="submit" disabled={busy}>
            {busy ? "Menyimpan…" : "Catat hari ini"}
          </NeuButton>
        </form>
      ) : (
        <p className="mt-3 text-sm text-slate-600">Hanya pemilik proyek yang bisa mencatat log menulis.</p>
      )}

      {err && (
        <div className="mt-3">
          <Notice>{err}</Notice>
        </div>
      )}

      <div className="mt-4 flex h-24 items-end gap-1" role="img" aria-label={`Grafik kata ${r.deret.length} hari terakhir`}>
        {r.deret.map((d) => (
          <div
            key={d.day}
            title={`${d.day}: ${d.words} kata`}
            className="flex-1 rounded-t bg-indigo-400/70"
            style={{ height: `${Math.max(3, Math.round((d.words / maks) * 100))}%` }}
          />
        ))}
      </div>
      <p className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>{r.deret[0]?.day?.slice(5)}</span>
        <span>{r.deret[r.deret.length - 1]?.day?.slice(5)}</span>
      </p>
    </GlassCard>
  );
}
