"use client";

import { useState } from "react";
import { STATUSES, progresBab } from "@/lib/skripsi.js";
import { labelMilestone, templateMilestone } from "@/lib/timeline.js";
import { wib } from "@/lib/deadline.js";
import { toICS } from "@/lib/ics.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";

const TONE_PROGRES = { final: "green", revisi: "amber", draf: "cyan" };

export default function TimelinePanel({ projectId, milestones, documents, editKey, onChanged }) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [target, setTarget] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyItem, setBusyItem] = useState("");
  const now = Date.now();
  const progres = progresBab(documents);

  function keEpoch(v) {
    if (!v) return null;
    const [y, m, d] = v.split("-").map(Number);
    return y && m && d ? wib(y, m, d) : null;
  }

  async function tambah(e) {
    e.preventDefault();
    setErr("");
    const nama = title.trim();
    if (!nama) {
      setErr("Isi nama milestone dulu (mis. Seminar proposal).");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, milestones: [{ title: nama, due_at: keEpoch(due) }] }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan milestone.");
        return;
      }
      setTitle("");
      setDue("");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function isiTemplate() {
    setErr("");
    const targetMs = keEpoch(target);
    if (!targetMs) {
      setErr("Isi tanggal sidang dulu untuk template milestone.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, milestones: templateMilestone(targetMs) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengisi template milestone.");
        return;
      }
      setTarget("");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function ubahSelesai(m) {
    setErr("");
    setBusyItem(m.id);
    try {
      const res = await fetch(`/api/milestones/${m.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, done: !m.done }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengubah milestone.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyItem("");
    }
  }

  async function hapus(m) {
    setErr("");
    setBusyItem(m.id);
    try {
      const res = await fetch(`/api/milestones/${m.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menghapus milestone.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyItem("");
    }
  }

  function eksporIcs() {
    const isi = toICS(
      milestones.map((m) => ({ id: m.id, title: m.title, due_at: m.due_at })),
      Date.now(),
    );
    const blob = new Blob([isi], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "timeline.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  return (
    <GlassCard>
      <PanelTitle hint="Target besar skripsi: proposal, tiap bab, sidang. Progres bab dihitung dari status berkas di panel Berkas.">
        Timeline
      </PanelTitle>

      {editKey ? (
        <form onSubmit={tambah} className="flex flex-col gap-2 sm:flex-row">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="mis. Seminar proposal"
            aria-label="Nama milestone"
            className="field min-w-0 flex-1 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
          />
          <input
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            aria-label="Tanggal milestone"
            className="field px-3 py-2 text-sm text-slate-700"
          />
          <NeuButton type="submit" disabled={busy}>
            {busy ? "Menyimpan…" : "Tambah milestone"}
          </NeuButton>
        </form>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik proyek yang bisa menambah milestone.</p>
      )}

      {err && (
        <div className="mt-3">
          <Notice>{err}</Notice>
        </div>
      )}

      {editKey && milestones.length === 0 && (
        <div className="neu-inset mt-4 flex flex-wrap items-end gap-2 p-3">
          <label className="text-xs text-slate-500">
            Target tanggal sidang
            <input
              type="date"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              aria-label="Target tanggal sidang"
              className="field mt-1 block px-3 py-1.5 text-sm text-slate-700"
            />
          </label>
          <NeuButton onClick={isiTemplate} disabled={busy}>
            Isi template skripsi
          </NeuButton>
        </div>
      )}

      <section className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Progres bab (dari status berkas)</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {progres.map((b) => (
            <Badge key={b.kind} tone={TONE_PROGRES[b.status] ?? "slate"}>
              {b.label}: {b.status ? STATUSES[b.status] : "belum ada"}
            </Badge>
          ))}
        </div>
      </section>

      <ul className="mt-5 space-y-2">
        {milestones.map((m) => {
          const lab = labelMilestone(m.due_at, m.done, now);
          return (
            <li key={m.id} className="neu flex items-start gap-3 p-3">
              {editKey ? (
                <input
                  type="checkbox"
                  checked={m.done}
                  disabled={busyItem === m.id}
                  onChange={() => ubahSelesai(m)}
                  aria-label={`Tandai selesai: ${m.title}`}
                  className="mt-1 h-4 w-4 accent-indigo-600"
                />
              ) : (
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${m.done ? "bg-emerald-500" : "bg-slate-300"}`} />
              )}
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium ${m.done ? "text-slate-400 line-through" : "text-slate-800"}`}>
                  {m.title}
                </p>
                <span className="mt-1 inline-block">
                  <Badge tone={lab.tone}>{lab.teks}</Badge>
                </span>
              </div>
              {editKey && (
                <button
                  type="button"
                  onClick={() => hapus(m)}
                  disabled={busyItem === m.id}
                  className="shrink-0 text-xs font-semibold text-slate-500 hover:text-red-600 disabled:opacity-50"
                >
                  Hapus
                </button>
              )}
            </li>
          );
        })}
        {!milestones.length && <li className="text-sm text-slate-500">Belum ada milestone.</li>}
      </ul>

      {milestones.some((m) => m.due_at != null) && (
        <div className="mt-4">
          <NeuButton onClick={eksporIcs}>Ekspor timeline .ics</NeuButton>
        </div>
      )}
    </GlassCard>
  );
}
