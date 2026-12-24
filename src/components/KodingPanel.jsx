"use client";

import { useState } from "react";
import { FiCopy, FiMic, FiSave, FiTag, FiTrash2 } from "react-icons/fi";
import { formatKodingMarkdown, matriksKoding, ringkasKoding } from "@/lib/koding.js";
import { copyText } from "@/lib/local.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle, PrimaryButton } from "./ui.jsx";

const KOSONG = { code: "", quote: "", source: "", theme: "" };

export default function KodingPanel({ projectId, codes, editKey, onChanged }) {
  const [form, setForm] = useState(KOSONG);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [audio, setAudio] = useState(null);
  const [sttBusy, setSttBusy] = useState(false);
  const [sttErr, setSttErr] = useState("");
  const [sttNote, setSttNote] = useState("");
  const [transkrip, setTranskrip] = useState("");

  const ubah = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const grup = ringkasKoding(codes);
  const matriks = matriksKoding(codes);

  async function tambah(e) {
    e.preventDefault();
    setErr("");
    setNote("");
    if (!form.code.trim() || !form.quote.trim()) {
      setErr("Kode dan kutipan wajib diisi.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/codes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, items: [form] }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan kode.");
        return;
      }
      setForm(KOSONG);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function hapus(it) {
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(`/api/codes/${it.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      if (!res.ok) {
        setErr("Gagal menghapus item koding.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function jalankanStt() {
    setSttErr("");
    setSttNote("");
    if (!audio) {
      setSttErr("Pilih file audio dulu (mp3/m4a/wav/webm/ogg, maks 20 MB).");
      return;
    }
    setSttBusy(true);
    try {
      const fd = new FormData();
      fd.append("editKey", editKey);
      fd.append("file", audio);
      const res = await fetch(`/api/projects/${projectId}/transkrip`, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSttErr(data.error || "Gagal membuat transkrip.");
        return;
      }
      setTranskrip(data.teks ?? "");
      setSttNote(`Transkrip selesai (${String(data.teks ?? "").length} karakter).`);
    } catch {
      setSttErr("Tidak bisa menghubungi server.");
    } finally {
      setSttBusy(false);
    }
  }

  async function simpanTranskrip() {
    setSttErr("");
    setSttNote("");
    if (!transkrip.trim()) {
      setSttErr("Transkrip masih kosong.");
      return;
    }
    setSttBusy(true);
    try {
      const judul = `Transkrip: ${(audio?.name || "audio").replace(/\.[^.]+$/, "")}`.slice(0, 120);
      const res = await fetch(`/api/projects/${projectId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, title: judul, body: transkrip.slice(0, 20000) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSttErr(data.error || "Gagal menyimpan catatan transkrip.");
        return;
      }
      setSttNote("Transkrip tersimpan sebagai Catatan (maks 20.000 karakter).");
      await onChanged();
    } catch {
      setSttErr("Tidak bisa menghubungi server.");
    } finally {
      setSttBusy(false);
    }
  }

  async function salin() {
    const ok = await copyText(formatKodingMarkdown(codes));
    setNote(ok ? "Ringkasan koding (Markdown) tersalin." : "Gagal menyalin koding.");
    setTimeout(() => setNote(""), 2500);
  }

  return (
    <GlassCard>
      <PanelTitle hint="Untuk skripsi kualitatif: tempel kutipan wawancara/dokumen, beri kode dan tema, lalu lihat matriks tema × sumber dan salin ke Bab 4.">
        <span className="inline-flex items-center gap-2">
          <FiTag className="h-4 w-4 text-indigo-600" /> Koding
        </span>
      </PanelTitle>

      {editKey && (
        <div className="mb-4 border-b border-white/60 pb-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <FiMic className="h-3.5 w-3.5" /> Transkrip audio wawancara (STT)
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Butuh STT_API_KEY di .env server (OpenAI/Whisper-compatible). File audio tidak disimpan di server.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              type="file"
              accept="audio/*,video/mp4,.mp3,.m4a,.wav,.ogg,.webm,.flac,.aac,.opus"
              onChange={(e) => setAudio(e.target.files?.[0] ?? null)}
              aria-label="File audio wawancara"
              className="text-xs text-slate-700"
            />
            <PrimaryButton onClick={jalankanStt} disabled={sttBusy}>
              {sttBusy ? "Memproses…" : "Transkrip audio"}
            </PrimaryButton>
          </div>
          {sttNote && (
            <div className="mt-2">
              <Notice tone="info">{sttNote}</Notice>
            </div>
          )}
          {sttErr && (
            <div className="mt-2">
              <Notice>{sttErr}</Notice>
            </div>
          )}
          {transkrip && (
            <>
              <textarea
                value={transkrip}
                onChange={(e) => setTranskrip(e.target.value)}
                rows={6}
                aria-label="Hasil transkrip"
                className="field mt-2 w-full resize-y px-3 py-2 text-xs leading-relaxed text-slate-800"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <NeuButton onClick={simpanTranskrip} disabled={sttBusy}>
                  <FiSave className="mr-1 inline h-3.5 w-3.5" /> Simpan sebagai Catatan
                </NeuButton>
                <NeuButton onClick={async () => {
                  const ok = await copyText(transkrip);
                  setSttNote(ok ? "Transkrip tersalin." : "Gagal menyalin transkrip.");
                }}>
                  <FiCopy className="mr-1 inline h-3.5 w-3.5" /> Salin transkrip
                </NeuButton>
              </div>
            </>
          )}
        </div>
      )}

      {editKey ? (
        <form onSubmit={tambah} className="grid gap-2 sm:grid-cols-2">
          <input
            value={form.code}
            onChange={ubah("code")}
            maxLength={60}
            placeholder="Kode (mis. Motivasi)"
            aria-label="Kode"
            className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
          />
          <input
            value={form.theme}
            onChange={ubah("theme")}
            maxLength={120}
            placeholder="Tema (opsional, mis. Faktor internal)"
            aria-label="Tema koding"
            className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
          />
          <input
            value={form.source}
            onChange={ubah("source")}
            maxLength={120}
            placeholder="Sumber (opsional, mis. Wawancara 1)"
            aria-label="Sumber koding"
            className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 sm:col-span-2"
          />
          <textarea
            value={form.quote}
            onChange={ubah("quote")}
            rows={2}
            maxLength={2000}
            placeholder="Tempel kutipan yang mendukung kode ini…"
            aria-label="Kutipan koding"
            className="field px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <PrimaryButton type="submit" disabled={busy}>
              {busy ? "Menyimpan…" : "Tambah kode"}
            </PrimaryButton>
          </div>
        </form>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik atau kolaborator yang bisa menambah koding.</p>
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

      <div className="mt-4 space-y-3">
        {grup.map((g) => (
          <section key={g.theme}>
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tema: {g.theme} <Badge>{g.jumlah} kutipan</Badge>
            </h3>
            <div className="mt-1.5 space-y-2">
              {g.kode.map((k) => (
                <div key={k.code} className="neu p-3">
                  <p className="text-sm font-semibold text-slate-800">
                    {k.code} <span className="text-xs font-normal text-slate-500">({k.jumlah})</span>
                  </p>
                  <ul className="mt-1.5 space-y-1.5">
                    {k.items.map((it) => (
                      <li key={it.id} className="flex items-start justify-between gap-2 text-sm text-slate-700">
                        <span className="min-w-0">
                          “{it.quote}”
                          {it.source && <span className="text-xs text-slate-500"> — {it.source}</span>}
                        </span>
                        {editKey && (
                          <button
                            type="button"
                            onClick={() => hapus(it)}
                            disabled={busy}
                            aria-label={`Hapus kode ${k.code}`}
                            className="shrink-0 text-xs font-semibold text-slate-500 hover:text-red-600 disabled:opacity-50"
                          >
                            <FiTrash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
        {!codes.length && <p className="text-sm text-slate-500">Belum ada kode. Tempel kutipan pertama di atas.</p>}
      </div>

      {codes.length > 0 && (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-500">
                  <th className="py-1 pr-3 font-semibold">Tema</th>
                  {matriks.kolom.map((k) => (
                    <th key={k} className="py-1 pr-3 font-semibold">
                      {k}
                    </th>
                  ))}
                  <th className="py-1 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {matriks.baris.map((b) => (
                  <tr key={b.theme} className="border-t border-slate-200/70 text-slate-800">
                    <td className="py-1 pr-3">{b.theme}</td>
                    {matriks.kolom.map((k) => (
                      <td key={k} className="py-1 pr-3">
                        {b.sel[k] ?? 0}
                      </td>
                    ))}
                    <td className="py-1 font-semibold">{b.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <button
              type="button"
              onClick={salin}
              className="neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700"
            >
              <FiCopy className="mr-1 inline h-3.5 w-3.5" /> Salin koding (Markdown)
            </button>
          </div>
        </>
      )}
    </GlassCard>
  );
}
