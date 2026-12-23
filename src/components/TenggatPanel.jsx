"use client";

import { useState } from "react";
import { parseDeadlines } from "@/lib/deadline.js";
import { toICS } from "@/lib/ics.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle, PrimaryButton } from "./ui.jsx";

const toInput = (ms) => {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function labelTenggat(due_at) {
  if (due_at == null) return { teks: "tanpa tenggat", tone: "slate" };
  const d = new Date(due_at);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(due_at);
  dueDay.setHours(0, 0, 0, 0);
  const diff = Math.round((dueDay - today) / 86400000);
  const jam = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  const tgl = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  if (diff < 0) return { teks: `terlambat ${-diff} hari · ${tgl}`, tone: "red" };
  if (diff === 0) return { teks: `hari ini · ${jam}`, tone: "amber" };
  if (diff === 1) return { teks: `besok · ${jam}`, tone: "amber" };
  if (diff <= 7) return { teks: `${diff} hari lagi · ${tgl} ${jam}`, tone: "cyan" };
  return { teks: `${tgl} ${jam}`, tone: "slate" };
}

export default function TenggatPanel({ projectId, tasks, editKey, onChanged }) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyTask, setBusyTask] = useState("");

  function urai() {
    setErr("");
    if (text.trim().length < 3) {
      setErr("Tempel dulu beberapa baris tugas atau chat.");
      return;
    }
    const items = parseDeadlines(text, Date.now()).map((t, i) => ({
      key: `${Date.now()}-${i}`,
      title: t.title,
      due: t.due_at ? toInput(t.due_at) : "",
    }));
    if (!items.length) {
      setErr("Tidak ada baris yang bisa dibaca.");
      return;
    }
    setPreview(items);
  }

  function ubahItem(key, patch) {
    setPreview((list) => list.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  }

  async function simpan() {
    const items = preview.filter((p) => p.title.trim()).map((p) => ({
      title: p.title.trim(),
      due_at: p.due ? new Date(p.due).getTime() : null,
    }));
    if (!items.length) {
      setErr("Isi minimal satu judul tugas.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(`/api/projects/${projectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, tasks: items }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan tugas.");
        return;
      }
      setText("");
      setPreview(null);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function ubahSelesai(t) {
    setBusyTask(t.id);
    setErr("");
    try {
      const res = await fetch(`/api/tasks/${t.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, done: !t.done }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengubah tugas.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyTask("");
    }
  }

  async function hapus(t) {
    setBusyTask(t.id);
    setErr("");
    try {
      const res = await fetch(`/api/tasks/${t.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menghapus tugas.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyTask("");
    }
  }

  function eksporIcs() {
    const isi = toICS(
      tasks.map((t) => ({ id: t.id, title: t.title, due_at: t.due_at })),
      Date.now(),
    );
    const blob = new Blob([isi], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tenggat.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }

  return (
    <GlassCard>
      <PanelTitle hint="Tempel chat atau catatan tugas. Tanggal seperti “besok”, “jumat”, “24/12” dikenali otomatis; hasilnya selalu bisa dikoreksi sebelum disimpan.">
        Tenggat
      </PanelTitle>

      {editKey ? (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder={"Tugas makalah statistik besok jam 23.59\nKuis Algoritma 24/12\nBaca bab 3"}
            className="field w-full resize-y px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
          />
          <div className="mt-2 flex items-center gap-2">
            <NeuButton onClick={urai}>Urai jadi tugas</NeuButton>
            {preview && (
              <NeuButton onClick={() => setPreview(null)} className="text-slate-500">
                Batal
              </NeuButton>
            )}
          </div>
        </>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik proyek yang bisa menambah tugas.</p>
      )}

      {err && (
        <div className="mt-3">
          <Notice>{err}</Notice>
        </div>
      )}

      {preview && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Periksa dulu, lalu simpan
          </p>
          {preview.map((it) => (
            <div key={it.key} className="neu space-y-2 p-3">
              <input
                value={it.title}
                onChange={(e) => ubahItem(it.key, { title: e.target.value })}
                maxLength={200}
                aria-label="Judul tugas"
                className="field w-full px-3 py-1.5 text-sm text-slate-800"
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="datetime-local"
                  value={it.due}
                  onChange={(e) => ubahItem(it.key, { due: e.target.value })}
                  aria-label="Tenggat"
                  className="field px-2.5 py-1.5 text-xs text-slate-700"
                />
                {!it.due && <Badge>tanpa tenggat</Badge>}
                <button
                  type="button"
                  onClick={() => setPreview((list) => list.filter((x) => x.key !== it.key))}
                  className="ml-auto text-xs font-semibold text-red-600 hover:underline"
                >
                  Buang
                </button>
              </div>
            </div>
          ))}
          <PrimaryButton onClick={simpan} disabled={busy}>
            {busy ? "Menyimpan…" : `Simpan ${preview.length} tugas`}
          </PrimaryButton>
        </div>
      )}

      <ul className="mt-5 space-y-2">
        {tasks.map((t) => {
          const lab = labelTenggat(t.due_at);
          return (
            <li key={t.id} className="neu flex items-start gap-3 p-3">
              {editKey ? (
                <input
                  type="checkbox"
                  checked={t.done}
                  disabled={busyTask === t.id}
                  onChange={() => ubahSelesai(t)}
                  aria-label={`Tandai selesai: ${t.title}`}
                  className="mt-1 h-4 w-4 accent-indigo-600"
                />
              ) : (
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${t.done ? "bg-emerald-500" : "bg-slate-300"}`} />
              )}
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium ${t.done ? "text-slate-400 line-through" : "text-slate-800"}`}>
                  {t.title}
                </p>
                {!t.done && (
                  <span className="mt-1 inline-block">
                    <Badge tone={lab.tone}>{lab.teks}</Badge>
                  </span>
                )}
              </div>
              {editKey && (
                <button
                  type="button"
                  onClick={() => hapus(t)}
                  disabled={busyTask === t.id}
                  className="shrink-0 text-xs font-semibold text-slate-500 hover:text-red-600 disabled:opacity-50"
                >
                  Hapus
                </button>
              )}
            </li>
          );
        })}
        {!tasks.length && <li className="text-sm text-slate-500">Belum ada tugas.</li>}
      </ul>

      {tasks.length > 0 && (
        <div className="mt-4">
          <NeuButton onClick={eksporIcs} disabled={!tasks.some((t) => t.due_at)}>
            Ekspor .ics ke kalender
          </NeuButton>
        </div>
      )}
    </GlassCard>
  );
}
