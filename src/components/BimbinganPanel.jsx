"use client";

import { useState } from "react";
import { CHAPTERS, URUTAN_BAB, ringkasanBimbingan } from "@/lib/skripsi.js";
import { copyText } from "@/lib/local.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";

const buangBullet = (s) => s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim();

export default function BimbinganPanel({ projectId, title, revisions, editKey, dosenToken, onChanged }) {
  const [chapter, setChapter] = useState("umum");
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyItem, setBusyItem] = useState("");

  const grup = URUTAN_BAB.map((ch) => ({ ch, items: revisions.filter((r) => r.chapter === ch) })).filter(
    (g) => g.items.length,
  );

  async function tambah(e) {
    e.preventDefault();
    setErr("");
    setNote("");
    const notes = text.split(/\r?\n/).map(buangBullet).filter(Boolean);
    if (!notes.length) {
      setErr("Tulis dulu minimal satu catatan (satu baris satu catatan).");
      return;
    }
    if (notes.length > 30) {
      setErr("Maksimal 30 catatan sekali tambah.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, chapter, notes }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menambah catatan bimbingan.");
        return;
      }
      setText("");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function ubahSelesai(r) {
    setErr("");
    setBusyItem(r.id);
    try {
      const res = await fetch(`/api/revisions/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, done: !r.done }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengubah catatan bimbingan.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyItem("");
    }
  }

  async function hapus(r) {
    setErr("");
    setBusyItem(r.id);
    try {
      const res = await fetch(`/api/revisions/${r.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menghapus catatan bimbingan.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyItem("");
    }
  }

  async function verifikasi(r) {
    setErr("");
    setBusyItem(r.id);
    try {
      const res = await fetch(`/api/revisions/${r.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareToken: dosenToken, verified: !r.verified }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal memverifikasi catatan.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyItem("");
    }
  }

  async function salinRingkasan() {
    const ok = await copyText(ringkasanBimbingan({ title, revisions, now: Date.now() }));
    setNote(ok ? "Ringkasan bimbingan tersalin." : "Gagal menyalin ringkasan.");
    setTimeout(() => setNote(""), 2500);
  }

  return (
    <GlassCard>
      <PanelTitle hint="Tempel catatan dosen saat bimbingan (satu baris satu catatan), pilih babnya, lalu centang yang sudah dikerjakan.">
        Bimbingan
      </PanelTitle>

      {editKey ? (
        <form onSubmit={tambah}>
          <select
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
            aria-label="Bab catatan"
            className="field px-3 py-2 text-sm text-slate-700"
          >
            {Object.entries(CHAPTERS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder={"Perbaiki rumusan masalah\nTambah 5 jurnal terbaru"}
            aria-label="Catatan bimbingan"
            className="field mt-2 w-full resize-y px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
          />
          <div className="mt-2">
            <NeuButton type="submit" disabled={busy}>
              {busy ? "Menyimpan…" : "Tambah catatan"}
            </NeuButton>
          </div>
        </form>
      ) : (
        <p className="text-sm text-slate-600">
          {dosenToken
            ? "Kamu masuk sebagai pembimbing: beri komentar di tab Kolaborasi dan verifikasi revisi lewat tombol di tiap catatan."
            : "Hanya pemilik proyek yang bisa menambah catatan bimbingan."}
        </p>
      )}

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

      {grup.map((g) => (
        <section key={g.ch} className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{CHAPTERS[g.ch]}</h3>
          <ul className="mt-2 space-y-2">
            {g.items.map((r) => (
              <li key={r.id} className="neu flex items-start gap-3 p-3">
                {editKey ? (
                  <input
                    type="checkbox"
                    checked={r.done}
                    disabled={busyItem === r.id}
                    onChange={() => ubahSelesai(r)}
                    aria-label={`Tandai selesai: ${r.note}`}
                    className="mt-1 h-4 w-4 accent-indigo-600"
                  />
                ) : (
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${r.done ? "bg-emerald-500" : "bg-amber-400"}`}
                  />
                )}
                <p className={`min-w-0 flex-1 text-sm ${r.done ? "text-slate-400 line-through" : "text-slate-800"}`}>
                  {r.note}
                </p>
                {(r.verified || dosenToken) && (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {r.verified && (
                      <Badge tone="green">Diverifikasi{r.verifiedBy ? ` · ${r.verifiedBy}` : ""}</Badge>
                    )}
                    {dosenToken && (
                      <button
                        type="button"
                        onClick={() => verifikasi(r)}
                        disabled={busyItem === r.id}
                        className="text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-50"
                      >
                        {r.verified ? "Batalkan verifikasi" : "Verifikasi"}
                      </button>
                    )}
                  </div>
                )}
                {editKey && (
                  <button
                    type="button"
                    onClick={() => hapus(r)}
                    disabled={busyItem === r.id}
                    className="shrink-0 text-xs font-semibold text-slate-500 hover:text-red-600 disabled:opacity-50"
                  >
                    Hapus
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!revisions.length && <p className="mt-4 text-sm text-slate-500">Belum ada catatan bimbingan.</p>}

      {revisions.length > 0 && (
        <div className="mt-4">
          <NeuButton onClick={salinRingkasan}>Salin ringkasan bimbingan</NeuButton>
        </div>
      )}
    </GlassCard>
  );
}
