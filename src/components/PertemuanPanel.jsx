"use client";

import { useState } from "react";
import { FiCalendar, FiTrash2 } from "react-icons/fi";
import { barisTindakLanjut, pertemuanKeIcsItems } from "@/lib/pertemuan.js";
import { toICS } from "@/lib/ics.js";
import { Badge, GlassCard, Notice, PanelTitle, PrimaryButton } from "./ui.jsx";
import { toast, useKonfirmasi } from "./umpan.jsx";

const KOSONG = { date: "", agenda: "", hasil: "", tindakLanjut: "" };

function unduh(nama, isi, tipe) {
  const url = URL.createObjectURL(new Blob([isi], { type: tipe }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const fmtTanggal = (ms) => new Date(ms).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

export default function PertemuanPanel({ projectId, pertemuan, editKey, onChanged }) {
  const [form, setForm] = useState(KOSONG);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { konfirmasi, dialog } = useKonfirmasi();

  const ubah = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function tambah(e) {
    e.preventDefault();
    setErr("");
    setNote("");
    if (!form.date || !form.agenda.trim()) {
      setErr("Tanggal dan agenda pertemuan wajib diisi.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/pertemuan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          editKey,
          dateAt: new Date(`${form.date}T00:00:00`).getTime(),
          agenda: form.agenda,
          hasil: form.hasil,
          tindakLanjut: form.tindakLanjut,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan pertemuan.");
        return;
      }
      const jumlahRevisi = barisTindakLanjut(form.tindakLanjut).length;
      setNote(jumlahRevisi ? `Pertemuan tersimpan · ${jumlahRevisi} tindak lanjut ditambahkan ke catatan bimbingan.` : "Pertemuan tersimpan.");
      setForm(KOSONG);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function hapus(p) {
    if (!(await konfirmasi("Catatan pertemuan ini akan dihapus.", { judul: `Hapus pertemuan ${fmtTanggal(p.dateAt ?? p.date)}?`, label: "Hapus" }))) return;
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(`/api/pertemuan/${p.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      if (!res.ok) {
        setErr("Gagal menghapus pertemuan.");
        return;
      }
      toast("Catatan pertemuan dihapus.");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  function unduhIcs() {
    unduh("jadwal-bimbingan.ics", toICS(pertemuanKeIcsItems(pertemuan)), "text/calendar;charset=utf-8");
  }

  return (
    <GlassCard>
      <PanelTitle hint="Catat jadwal dan hasil bimbingan. Tindak lanjut (satu baris satu poin) otomatis masuk sebagai catatan revisi di panel atas.">
        <span className="inline-flex items-center gap-2">
          <FiCalendar className="h-4 w-4 text-indigo-600" /> Pertemuan bimbingan
        </span>
      </PanelTitle>

      {editKey ? (
        <form onSubmit={tambah} className="grid gap-2 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Tanggal</span>
            <input
              type="date"
              value={form.date}
              onChange={ubah("date")}
              aria-label="Tanggal pertemuan"
              className="field w-full px-3 py-1.5 text-sm text-slate-800"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Agenda</span>
            <input
              value={form.agenda}
              onChange={ubah("agenda")}
              maxLength={300}
              placeholder="mis. Bahas Bab 1 & 2"
              aria-label="Agenda pertemuan"
              className="field w-full px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block font-medium text-slate-700">Hasil / catatan</span>
            <textarea
              value={form.hasil}
              onChange={ubah("hasil")}
              rows={2}
              maxLength={3000}
              placeholder="Apa yang disepakati dengan dosen…"
              aria-label="Hasil pertemuan"
              className="field w-full resize-y px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block font-medium text-slate-700">Tindak lanjut (satu baris satu poin, opsional)</span>
            <textarea
              value={form.tindakLanjut}
              onChange={ubah("tindakLanjut")}
              rows={2}
              maxLength={1000}
              placeholder={"Perbaiki rumusan masalah\nTambah 5 jurnal terbaru"}
              aria-label="Tindak lanjut pertemuan"
              className="field w-full resize-y px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
            />
          </label>
          <div className="sm:col-span-2">
            <PrimaryButton type="submit" disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan pertemuan"}
            </PrimaryButton>
          </div>
        </form>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik atau kolaborator yang bisa mencatat pertemuan.</p>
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

      <ul className="mt-4 space-y-2">
        {pertemuan.map((p) => (
          <li key={p.id} className="neu p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="indigo">{fmtTanggal(p.dateAt)}</Badge>
                  <span className="break-words text-sm font-semibold text-slate-900">{p.agenda}</span>
                </div>
                {p.hasil && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{p.hasil}</p>}
                {p.tindakLanjut && (
                  <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">
                    <span className="font-semibold">Tindak lanjut:</span> {p.tindakLanjut}
                  </p>
                )}
              </div>
              {editKey && (
                <button
                  type="button"
                  onClick={() => hapus(p)}
                  disabled={busy}
                  aria-label={`Hapus pertemuan ${p.agenda}`}
                  className="shrink-0 text-xs font-semibold text-slate-500 hover:text-red-600 disabled:opacity-50"
                >
                  <FiTrash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </li>
        ))}
        {!pertemuan.length && (
          <li className="text-sm text-slate-500">Belum ada catatan pertemuan. Jadwalkan bimbingan pertama di atas.</li>
        )}
      </ul>

      {pertemuan.length > 0 && (
        <div className="mt-3">
          <button type="button" onClick={unduhIcs} className="neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700">
            Unduh jadwal bimbingan (.ics)
          </button>
        </div>
      )}
      {dialog}
    </GlassCard>
  );
}
