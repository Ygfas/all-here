"use client";

import { useState } from "react";
import { OUTLINE_BAB, progresOutline, ringkasAdmin } from "@/lib/alur.js";
import { CHAPTERS } from "@/lib/skripsi.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";

const TONE = (selesai, total) => (total > 0 && selesai === total ? "green" : selesai > 0 ? "indigo" : "slate");

export default function AlurPanel({ projectId, outline = [], admin = [], editKey, onChanged }) {
  const [bab, setBab] = useState("bab1");
  const [subJudul, setSubJudul] = useState("");
  const [judulSyarat, setJudulSyarat] = useState("");
  const [urlSyarat, setUrlSyarat] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const progres = progresOutline(outline);
  const syarat = ringkasAdmin(admin);

  async function kirim(url, method, body) {
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Permintaan gagal.");
        return false;
      }
      await onChanged();
      return true;
    } catch {
      setErr("Tidak bisa menghubungi server.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function tambahSubbab(e) {
    e.preventDefault();
    const title = subJudul.trim();
    if (!title) {
      setErr("Judul subbab wajib diisi.");
      return;
    }
    const ok = await kirim(`/api/projects/${projectId}/outline`, "POST", { editKey, chapter: bab, title });
    if (ok) setSubJudul("");
  }

  async function tambahSyarat(e) {
    e.preventDefault();
    const title = judulSyarat.trim();
    if (!title) {
      setErr("Nama syarat wajib diisi.");
      return;
    }
    const ok = await kirim(`/api/projects/${projectId}/admin`, "POST", { editKey, title, url: urlSyarat.trim() });
    if (ok) {
      setJudulSyarat("");
      setUrlSyarat("");
    }
  }

  return (
    <GlassCard>
      <PanelTitle hint="Rencana subbab tiap bab dan daftar berkas wajib menjelang sidang. Centang yang sudah selesai; subbab dan syarat bisa ditambah/dihapus sendiri.">
        Alur skripsi
      </PanelTitle>

      {err && (
        <div className="mb-3">
          <Notice>{err}</Notice>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Outline bab</h3>
            <Badge tone={TONE(progres.selesai, progres.total)}>
              {progres.selesai}/{progres.total} subbab
            </Badge>
          </div>

          {!outline.length && (
            <p className="neu mt-2 p-3 text-sm text-slate-500">
              Belum ada subbab.{" "}
              {editKey ? "Tambahkan di bawah, atau buat proyek baru dengan template skripsi." : "Pemilik belum mengisi."}
            </p>
          )}

          <div className="mt-3 space-y-3">
            {Object.keys(OUTLINE_BAB).map((chapter) => {
              const items = outline.filter((o) => o.chapter === chapter);
              if (!items.length && !editKey) return null;
              const pb = progres.perBab.find((b) => b.chapter === chapter);
              return (
                <div key={chapter} className="neu p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {CHAPTERS[chapter] ?? chapter} · {pb.selesai}/{pb.total} subbab
                  </p>
                  <ul className="mt-1 space-y-1.5">
                    {items.map((item) => (
                      <li key={item.id} className="flex items-start gap-2">
                        {editKey ? (
                          <input
                            type="checkbox"
                            checked={item.done}
                            disabled={busy}
                            onChange={(e) =>
                              kirim(`/api/outline/${item.id}`, "PATCH", { editKey, done: e.target.checked })
                            }
                            aria-label={`Subbab: ${item.title}`}
                            className="mt-1 accent-indigo-600"
                          />
                        ) : (
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.done ? "bg-indigo-500" : "bg-slate-300"}`}
                          />
                        )}
                        <span
                          className={`min-w-0 flex-1 break-words text-sm ${
                            item.done ? "text-slate-400 line-through" : "text-slate-800"
                          }`}
                        >
                          {item.title}
                        </span>
                        {editKey && (
                          <button
                            type="button"
                            onClick={() => kirim(`/api/outline/${item.id}`, "DELETE", { editKey })}
                            disabled={busy}
                            aria-label={`Hapus subbab ${item.title}`}
                            className="shrink-0 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                          >
                            ×
                          </button>
                        )}
                      </li>
                    ))}
                    {!items.length && <li className="text-xs text-slate-400">Belum ada subbab untuk bab ini.</li>}
                  </ul>
                </div>
              );
            })}
          </div>

          {editKey ? (
            <form onSubmit={tambahSubbab} className="mt-3 flex flex-wrap items-end gap-2">
              <label className="text-xs font-semibold text-slate-600">
                Bab
                <select
                  value={bab}
                  onChange={(e) => setBab(e.target.value)}
                  aria-label="Bab untuk subbab baru"
                  className="field mt-1 block px-2 py-1.5 text-sm"
                >
                  {Object.entries(OUTLINE_BAB).map(([id, items]) => (
                    <option key={id} value={id}>
                      {CHAPTERS[id] ?? id} ({items.length})
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0 flex-1 text-xs font-semibold text-slate-600">
                Judul subbab
                <input
                  value={subJudul}
                  onChange={(e) => setSubJudul(e.target.value)}
                  maxLength={120}
                  placeholder="mis. Definisi jam belajar"
                  aria-label="Judul subbab baru"
                  className="field mt-1 w-full px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
                />
              </label>
              <NeuButton type="submit" disabled={busy} className="!px-3 !py-1.5">
                Tambah subbab
              </NeuButton>
            </form>
          ) : (
            <p className="mt-3 text-xs text-slate-500">Hanya pemilik atau kolaborator yang bisa mengubah outline.</p>
          )}
        </section>

        <section className="min-w-0 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Kelengkapan sidang</h3>
            <Badge tone={TONE(syarat.selesai, syarat.total)}>
              {syarat.selesai}/{syarat.total} berkas
            </Badge>
          </div>

          {!admin.length && (
            <p className="neu mt-2 p-3 text-sm text-slate-500">
              Belum ada daftar berkas wajib.{" "}
              {editKey ? "Tambahkan di bawah." : "Pemilik belum mengisi."}
            </p>
          )}

          <ul className="mt-3 space-y-1.5">
            {admin.map((item) => (
              <li key={item.id} className="neu flex items-start gap-2 p-2.5">
                {editKey ? (
                  <input
                    type="checkbox"
                    checked={item.done}
                    disabled={busy}
                    onChange={(e) => kirim(`/api/admin/${item.id}`, "PATCH", { editKey, done: e.target.checked })}
                    aria-label={`Syarat: ${item.title}`}
                    className="mt-1 accent-indigo-600"
                  />
                ) : (
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.done ? "bg-emerald-500" : "bg-slate-300"}`}
                  />
                )}
                <span className="min-w-0 flex-1">
                  <span
                    className={`block break-words text-sm ${item.done ? "text-slate-400 line-through" : "text-slate-800"}`}
                  >
                    {item.title}
                  </span>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      {item.url}
                    </a>
                  )}
                </span>
                {editKey && (
                  <button
                    type="button"
                    onClick={() => kirim(`/api/admin/${item.id}`, "DELETE", { editKey })}
                    disabled={busy}
                    aria-label={`Hapus syarat ${item.title}`}
                    className="shrink-0 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>

          {editKey ? (
            <form onSubmit={tambahSyarat} className="mt-3 flex flex-col gap-2">
              <input
                value={judulSyarat}
                onChange={(e) => setJudulSyarat(e.target.value)}
                maxLength={120}
                placeholder="Nama berkas/syarat"
                aria-label="Nama syarat sidang baru"
                className="field w-full px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
              />
              <div className="flex flex-wrap gap-2">
                <input
                  value={urlSyarat}
                  onChange={(e) => setUrlSyarat(e.target.value)}
                  maxLength={500}
                  placeholder="Tautan (opsional) https://…"
                  aria-label="Tautan syarat sidang"
                  className="field min-w-0 flex-1 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
                />
                <NeuButton type="submit" disabled={busy} className="!px-3 !py-1.5">
                  Tambah syarat
                </NeuButton>
              </div>
            </form>
          ) : (
            <p className="mt-3 text-xs text-slate-500">Hanya pemilik atau kolaborator yang bisa mengubah daftar ini.</p>
          )}
        </section>
      </div>
    </GlassCard>
  );
}
