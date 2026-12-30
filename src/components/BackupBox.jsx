"use client";

import { useRef, useState } from "react";
import { buatBackup } from "@/lib/backup.js";
import { teksRingkas } from "@/lib/snapshot.js";
import { GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";
import { toast, useKonfirmasi } from "./umpan.jsx";

const tanggal = (ms) =>
  new Date(ms).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function BackupBox({ project, editKey, onChanged, className = "" }) {
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [versiLabel, setVersiLabel] = useState("");
  const [busyVersi, setBusyVersi] = useState("");
  const fileRef = useRef(null);
  const { konfirmasi, dialog } = useKonfirmasi();

  const snapshots = project.snapshots ?? [];

  function unduh() {
    const backup = buatBackup(project, editKey, Date.now());
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cadangan-${project.id}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
    setNote("Cadangan diunduh (berisi kunci edit proyek — simpan baik-baik).");
    setTimeout(() => setNote(""), 3000);
  }

  async function pulihkan(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setNote("");
    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setErr("File cadangan tidak bisa dibaca (bukan JSON).");
      e.target.value = "";
      return;
    }
    if (!parsed || parsed.projectId !== project.id) {
      setErr("File cadangan berasal dari proyek lain.");
      e.target.value = "";
      return;
    }
    const yakin = await konfirmasi(
      "Tugas, catatan bimbingan, kutipan, milestone, checklist, catatan, outline, syarat sidang, dan berkas tautan akan diganti dengan isi cadangan. Kondisi sekarang otomatis disimpan sebagai versi.",
      { judul: "Pulihkan cadangan?", label: "Pulihkan" },
    );
    if (!yakin) {
      e.target.value = "";
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, backup: parsed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal memulihkan cadangan.");
        return;
      }
      toast("Cadangan dipulihkan.");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  async function simpanVersi(e) {
    e.preventDefault();
    setErr("");
    setNote("");
    setBusyVersi("baru");
    try {
      const res = await fetch(`/api/projects/${project.id}/snapshots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, label: versiLabel.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan versi.");
        return;
      }
      setVersiLabel("");
      setNote(`Versi “${data.label}” disimpan.`);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyVersi("");
    }
  }

  async function pulihkanVersi(s) {
    if (
      !(await konfirmasi(
        `Kondisi sekarang otomatis disimpan dulu sebagai versi baru.`,
        { judul: `Pulihkan versi “${s.label}” (${tanggal(s.createdAt)})?`, label: "Pulihkan" },
      ))
    ) {
      return;
    }
    setErr("");
    setNote("");
    setBusyVersi(s.id);
    try {
      const res = await fetch(`/api/snapshots/${s.id}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal memulihkan versi.");
        return;
      }
      toast("Versi dipulihkan.");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyVersi("");
    }
  }

  async function hapusVersi(s) {
    if (!(await konfirmasi("Versi ini akan dihapus dari riwayat.", { judul: `Hapus versi “${s.label}” (${tanggal(s.createdAt)})?`, label: "Hapus" }))) return;
    setErr("");
    setNote("");
    setBusyVersi(s.id);
    try {
      const res = await fetch(`/api/snapshots/${s.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menghapus versi.");
        return;
      }
      toast("Versi dihapus.");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyVersi("");
    }
  }

  return (
    <GlassCard className={className}>
      <PanelTitle hint="Tanpa akun, cadangan ini menyimpan isi proyek (bukan file PDF dan CSV lokal). File berisi kunci edit proyek — simpan baik-baik.">
        Cadangan
      </PanelTitle>
      {editKey ? (
        <div className="flex flex-wrap items-center gap-2">
          <NeuButton onClick={unduh}>Unduh cadangan (.json)</NeuButton>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={pulihkan}
            className="sr-only"
            disabled={busy}
            aria-label="File cadangan"
          />
          <NeuButton onClick={() => fileRef.current?.click()} disabled={busy}>
            {busy ? "Memulihkan…" : "Pulihkan dari file"}
          </NeuButton>
        </div>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik proyek yang bisa mengunduh atau memulihkan cadangan.</p>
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

      <div className="mt-4 border-t border-white/60 pt-4">
        <h3 className="text-sm font-bold text-slate-900">Riwayat versi</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Versi tersimpan di server (maksimal 20 terbaru). Memulihkan cadangan atau versi otomatis menyimpan kondisi
          sekarang dulu, jadi bisa dibatalkan.
        </p>
        {editKey ? (
          <form onSubmit={simpanVersi} className="mt-2 flex flex-wrap items-center gap-2">
            <input
              value={versiLabel}
              onChange={(e) => setVersiLabel(e.target.value)}
              maxLength={80}
              placeholder="Label versi (opsional)"
              aria-label="Label versi"
              className="field min-w-0 flex-1 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <NeuButton type="submit" disabled={busyVersi === "baru"} className="!px-3 !py-1.5">
              {busyVersi === "baru" ? "Menyimpan…" : "Simpan versi sekarang"}
            </NeuButton>
          </form>
        ) : (
          <p className="mt-2 text-xs text-slate-500">Hanya pemilik atau kolaborator yang bisa menyimpan/memulihkan versi.</p>
        )}
        <ul className="mt-3 space-y-2">
          {snapshots.map((s) => (
            <li key={s.id} className="neu p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="min-w-0 break-words text-sm font-semibold text-slate-800">{s.label || "Versi"}</span>
                <span className="text-xs text-slate-400">{tanggal(s.createdAt)}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{teksRingkas(s.ringkas)}</p>
              {editKey && (
                <div className="mt-1.5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => pulihkanVersi(s)}
                    disabled={Boolean(busyVersi)}
                    className="text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-50"
                  >
                    Pulihkan
                  </button>
                  <button
                    type="button"
                    onClick={() => hapusVersi(s)}
                    disabled={Boolean(busyVersi)}
                    className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    Hapus
                  </button>
                </div>
              )}
            </li>
          ))}
          {!snapshots.length && (
            <li className="neu p-3 text-sm text-slate-500">
              Belum ada versi tersimpan. Klik “Simpan versi sekarang” untuk membuat titik pulih sebelum perubahan besar.
            </li>
          )}
        </ul>
      </div>
      {dialog}
    </GlassCard>
  );
}
