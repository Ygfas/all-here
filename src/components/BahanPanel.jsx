"use client";

import { useRef, useState } from "react";
import { KINDS, STATUSES } from "@/lib/skripsi.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";
import { toast, useKonfirmasi } from "./umpan.jsx";

const MAX_BYTES = 12 * 1024 * 1024;
const TONE_STATUS = { draf: "slate", revisi: "amber", final: "green" };
const CATAT_KOSONG = { title: "", kind: "lainnya", status: "draf", url: "" };

export default function BahanPanel({ projectId, documents, editKey, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [hapusBusy, setHapusBusy] = useState("");
  const [busyDoc, setBusyDoc] = useState("");
  const [kindUnggah, setKindUnggah] = useState("proposal");
  const [catat, setCatat] = useState(CATAT_KOSONG);
  const [catatBusy, setCatatBusy] = useState(false);
  const inputRef = useRef(null);
  const { konfirmasi, dialog } = useKonfirmasi();

  async function unggah(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setNote("");
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      setErr("File harus berupa PDF.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_BYTES) {
      setErr("PDF terlalu besar (maksimal 12 MB).");
      e.target.value = "";
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("editKey", editKey);
      form.append("kind", kindUnggah);
      const res = await fetch(`/api/projects/${projectId}/documents`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengunggah dokumen.");
        return;
      }
      setNote(`"${data.title}" masuk (${KINDS[data.kind] ?? data.kind}): ${data.pages} halaman, ${data.chunks} potongan teks.`);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
      e.target.value = "";
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function ubah(doc, patch) {
    setErr("");
    setBusyDoc(doc.id);
    try {
      const res = await fetch(`/api/projects/${projectId}/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, kind: doc.kind, status: doc.status, url: doc.url ?? "", ...patch }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengubah berkas.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusyDoc("");
    }
  }

  async function catatBerkas(e) {
    e.preventDefault();
    setErr("");
    setNote("");
    const title = catat.title.trim();
    if (!title) {
      setErr("Nama berkas wajib diisi.");
      return;
    }
    setCatatBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, title, kind: catat.kind, status: catat.status, url: catat.url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mencatat berkas.");
        return;
      }
      setCatat(CATAT_KOSONG);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setCatatBusy(false);
    }
  }

  async function hapus(doc) {
    if (!(await konfirmasi(`Berkas dan teks hasil ekstraksinya akan dihapus.`, { judul: `Hapus “${doc.title}”?`, label: "Hapus" }))) return;
    setErr("");
    setHapusBusy(doc.id);
    try {
      const res = await fetch(`/api/projects/${projectId}/documents/${doc.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menghapus dokumen.");
        return;
      }
      toast("Berkas dihapus.");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setHapusBusy("");
    }
  }

  return (
    <GlassCard>
      <PanelTitle hint="Unggah PDF (teksnya bisa ditanya), lalu tandai bab dan statusnya. File lain seperti .docx cukup dicatat sebagai tautan.">
        Berkas
      </PanelTitle>

      {editKey ? (
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`neu-btn inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-700 ${
              busy ? "pointer-events-none opacity-60" : ""
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={unggah}
              className="sr-only"
              disabled={busy}
            />
            {busy ? "Memproses PDF…" : "Pilih file PDF"}
          </label>
          <select
            value={kindUnggah}
            onChange={(e) => setKindUnggah(e.target.value)}
            aria-label="Jenis berkas PDF"
            className="field px-2.5 py-2 text-xs text-slate-700"
          >
            {Object.entries(KINDS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik proyek yang bisa menambah atau menghapus berkas.</p>
      )}

      {busy && (
        <p className="mt-2 text-xs text-slate-500">
          Halaman pertama bisa makan 10–30 detik: model pencarian sedang dimuat dan teks dihitung.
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

      <ul className="mt-4 space-y-2">
        {documents.map((d) => (
          <li key={d.id} className="neu p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800" title={d.title}>
                  {d.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {d.pages > 0
                    ? `${d.pages} hal · ${d.chunks} potongan`
                    : d.url
                      ? "berkas tautan"
                      : "catatan berkas"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {d.url && (
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Buka
                  </a>
                )}
                {editKey && (
                  <button
                    type="button"
                    onClick={() => hapus(d)}
                    disabled={hapusBusy === d.id}
                    className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    {hapusBusy === d.id ? "Menghapus…" : "Hapus"}
                  </button>
                )}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {editKey ? (
                <>
                  <select
                    value={d.kind}
                    onChange={(e) => ubah(d, { kind: e.target.value })}
                    disabled={busyDoc === d.id}
                    aria-label={`Jenis berkas ${d.title}`}
                    className="field px-2 py-1 text-xs text-slate-700"
                  >
                    {Object.entries(KINDS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={d.status}
                    onChange={(e) => ubah(d, { status: e.target.value })}
                    disabled={busyDoc === d.id}
                    aria-label={`Status berkas ${d.title}`}
                    className="field px-2 py-1 text-xs text-slate-700"
                  >
                    {Object.entries(STATUSES).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <>
                  <Badge tone="indigo">{KINDS[d.kind] ?? d.kind}</Badge>
                  <Badge tone={TONE_STATUS[d.status] ?? "slate"}>{STATUSES[d.status] ?? d.status}</Badge>
                </>
              )}
            </div>
          </li>
        ))}
        {!documents.length && <li className="text-sm text-slate-500">Belum ada berkas.</li>}
      </ul>

      {editKey && (
        <form onSubmit={catatBerkas} className="neu-inset mt-4 space-y-2 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Catat berkas lain (docx, xlsx, gambar)
          </p>
          <input
            value={catat.title}
            onChange={(e) => setCatat((c) => ({ ...c, title: e.target.value }))}
            maxLength={120}
            placeholder="mis. Bab 1 revisi 3.docx"
            aria-label="Nama berkas"
            className="field w-full px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
          />
          <div className="flex flex-wrap gap-2">
            <select
              value={catat.kind}
              onChange={(e) => setCatat((c) => ({ ...c, kind: e.target.value }))}
              aria-label="Jenis berkas baru"
              className="field px-2 py-1.5 text-xs text-slate-700"
            >
              {Object.entries(KINDS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={catat.status}
              onChange={(e) => setCatat((c) => ({ ...c, status: e.target.value }))}
              aria-label="Status berkas baru"
              className="field px-2 py-1.5 text-xs text-slate-700"
            >
              {Object.entries(STATUSES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <input
            value={catat.url}
            onChange={(e) => setCatat((c) => ({ ...c, url: e.target.value }))}
            maxLength={500}
            placeholder="https://drive.google.com/... (opsional)"
            aria-label="Tautan berkas"
            className="field w-full px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
          />
          <NeuButton type="submit" disabled={catatBusy}>
            {catatBusy ? "Menyimpan…" : "Catat berkas"}
          </NeuButton>
        </form>
      )}

      {documents.length > 0 && (
        <p className="mt-3 text-xs text-slate-500">
          Tanya lewat kotak di atas. Jawaban menyebut nama dokumen dan halamannya. <Badge tone="cyan">tanpa API key</Badge>
        </p>
      )}
      {dialog}
    </GlassCard>
  );
}
