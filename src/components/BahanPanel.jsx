"use client";

import { useRef, useState } from "react";
import { Badge, GlassCard, Notice, PanelTitle } from "./ui.jsx";

const MAX_BYTES = 12 * 1024 * 1024;

export default function BahanPanel({ projectId, documents, editKey, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [hapusBusy, setHapusBusy] = useState("");
  const inputRef = useRef(null);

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
      const res = await fetch(`/api/projects/${projectId}/documents`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengunggah dokumen.");
        return;
      }
      setNote(`"${data.title}" masuk: ${data.pages} halaman, ${data.chunks} potongan teks.`);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
      e.target.value = "";
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function hapus(doc) {
    if (!window.confirm(`Hapus "${doc.title}" dari proyek ini?`)) return;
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
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setHapusBusy("");
    }
  }

  return (
    <GlassCard>
      <PanelTitle hint="PDF kuliah atau jurnal. Teksnya dipecah per halaman supaya kutipan jawaban bisa ditunjuk.">
        Bahan
      </PanelTitle>

      {editKey ? (
        <label
          className={`neu-btn inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-700 ${
            busy ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <input ref={inputRef} type="file" accept=".pdf,application/pdf" onChange={unggah} className="sr-only" disabled={busy} />
          {busy ? "Memproses PDF…" : "Pilih file PDF"}
        </label>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik proyek yang bisa menambah atau menghapus dokumen.</p>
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
          <li key={d.id} className="neu flex items-start justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800" title={d.title}>
                {d.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {d.pages} hal · {d.chunks} potongan
              </p>
            </div>
            {editKey && (
              <button
                type="button"
                onClick={() => hapus(d)}
                disabled={hapusBusy === d.id}
                className="shrink-0 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
              >
                {hapusBusy === d.id ? "Menghapus…" : "Hapus"}
              </button>
            )}
          </li>
        ))}
        {!documents.length && <li className="text-sm text-slate-500">Belum ada dokumen.</li>}
      </ul>

      {documents.length > 0 && (
        <p className="mt-3 text-xs text-slate-500">
          Tanya lewat kotak di atas. Jawaban menyebut nama dokumen dan halamannya. <Badge tone="cyan">tanpa API key</Badge>
        </p>
      )}
    </GlassCard>
  );
}
