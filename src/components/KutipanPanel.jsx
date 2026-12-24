"use client";

import { useState } from "react";
import { formatBibTeX, formatDaftarPustaka, sitasiDalamTeks, GAYA } from "@/lib/kutipan.js";
import { CHAPTERS } from "@/lib/skripsi.js";
import { parseReferensi, saringReferensiBaru } from "@/lib/referensi.js";
import { copyText } from "@/lib/local.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";

const KOSONG = { text: "", author: "", year: "", title: "", page: "", source: "", url: "", chapter: "umum" };

export default function KutipanPanel({ projectId, quotes, editKey, onChanged }) {
  const [form, setForm] = useState(KOSONG);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [hapusBusy, setHapusBusy] = useState("");
  const [babBusy, setBabBusy] = useState("");
  const [gaya, setGaya] = useState("apa");
  const [babFilter, setBabFilter] = useState("semua");
  const [doi, setDoi] = useState("");
  const [doiBusy, setDoiBusy] = useState(false);
  const [sitasi, setSitasi] = useState(null);
  const [sitasiErr, setSitasiErr] = useState("");
  const [sitasiBusy, setSitasiBusy] = useState(false);
  const [imporTeks, setImporTeks] = useState("");
  const [imporBusy, setImporBusy] = useState(false);

  const tampil = babFilter === "semua" ? quotes : quotes.filter((q) => (q.chapter ?? "umum") === babFilter);

  const ubah = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function simpan(e) {
    e.preventDefault();
    setErr("");
    setNote("");
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/quotes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, ...form }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan kutipan.");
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

  async function hapus(q) {
    if (!window.confirm("Hapus kutipan ini dari proyek?")) return;
    setErr("");
    setHapusBusy(q.id);
    try {
      const res = await fetch(`/api/quotes/${q.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menghapus kutipan.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setHapusBusy("");
    }
  }

  async function salinDaftar() {
    const ok = await copyText(formatDaftarPustaka(tampil, gaya));
    setNote(ok ? `Daftar pustaka (${GAYA[gaya]}) tersalin.` : "Gagal menyalin daftar pustaka.");
    setTimeout(() => setNote(""), 2500);
  }

  async function salinBibTeX() {
    const ok = await copyText(formatBibTeX(quotes));
    setNote(ok ? "BibTeX tersalin." : "Gagal menyalin BibTeX.");
    setTimeout(() => setNote(""), 2500);
  }

  function unduhBibTeX() {
    const url = URL.createObjectURL(new Blob([formatBibTeX(quotes)], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "daftar-pustaka.bib";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function bacaFileReferensi(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setImporTeks(await file.text());
      setNote(`File ${file.name} dimuat — klik "Impor referensi" untuk menyimpan.`);
    } catch {
      setErr("File referensi tidak bisa dibaca.");
    }
    e.target.value = "";
  }

  async function salinSitasi(q) {
    const ok = await copyText(sitasiDalamTeks(quotes, q, gaya));
    setNote(ok ? `Sitasi ${sitasiDalamTeks(quotes, q, gaya)} tersalin.` : "Gagal menyalin sitasi.");
    setTimeout(() => setNote(""), 2500);
  }

  async function ubahBab(q, chapter) {
    setErr("");
    setBabBusy(q.id);
    try {
      const res = await fetch(`/api/quotes/${q.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, chapter }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengubah bab kutipan.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBabBusy("");
    }
  }

  async function ambilDoi() {
    setErr("");
    setNote("");
    setDoiBusy(true);
    try {
      const res = await fetch(`/api/doi?doi=${encodeURIComponent(doi)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengambil DOI.");
        return;
      }
      if (!saringReferensiBaru([data.referensi], quotes).length) {
        setNote("Referensi DOI ini sudah ada di daftar pustaka.");
        return;
      }
      const post = await fetch(`/api/projects/${projectId}/quotes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, ...data.referensi }),
      });
      const hasil = await post.json().catch(() => ({}));
      if (!post.ok) {
        setErr(hasil.error || "Gagal menyimpan referensi DOI.");
        return;
      }
      setDoi("");
      setNote(`Referensi ditambahkan: ${data.referensi.author} (${data.referensi.year}).`);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setDoiBusy(false);
    }
  }

  async function imporReferensi() {
    setErr("");
    setNote("");
    const { items } = parseReferensi(imporTeks);
    if (!items.length) {
      setErr("Tidak ada referensi yang dikenali. Tempel isi file .bib atau .ris.");
      return;
    }
    const baru = saringReferensiBaru(items, quotes).slice(0, 30);
    if (!baru.length) {
      setNote("Semua referensi sudah ada di daftar pustaka.");
      return;
    }
    setImporBusy(true);
    let ok = 0;
    try {
      for (const r of baru) {
        const res = await fetch(`/api/projects/${projectId}/quotes`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ editKey, referensi: true, text: "", ...r }),
        });
        if (res.ok) ok++;
      }
      setImporTeks("");
      setNote(`${ok} referensi diimpor dari ${items.length} entri.`);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setImporBusy(false);
    }
  }

  async function cekSitasi() {
    setSitasiErr("");
    setSitasiBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/sitasi`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSitasiErr(data.error || "Gagal memeriksa sitasi.");
        return;
      }
      setSitasi(data);
    } catch {
      setSitasiErr("Tidak bisa menghubungi server.");
    } finally {
      setSitasiBusy(false);
    }
  }

  return (
    <GlassCard className="lg:col-span-2">
      <PanelTitle hint="Simpan kutipan penting dari buku, jurnal, atau PDF. Tandai babnya, susun daftar pustaka APA/Chicago/IEEE, salin sitasi dalam teks, atau impor referensi dari BibTeX/RIS dan DOI.">
        Kutipan
      </PanelTitle>

      {editKey ? (
        <form onSubmit={simpan} className="space-y-2">
          <textarea
            value={form.text}
            onChange={ubah("text")}
            rows={2}
            placeholder="Tempel kutipan yang mau dipakai di skripsi…"
            aria-label="Teks kutipan"
            className="field w-full resize-y px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              value={form.author}
              onChange={ubah("author")}
              maxLength={120}
              placeholder="Penulis (mis. Sugiyono)"
              aria-label="Penulis"
              className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <input
              value={form.year}
              onChange={ubah("year")}
              maxLength={4}
              inputMode="numeric"
              placeholder="Tahun (mis. 2020)"
              aria-label="Tahun"
              className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <input
              value={form.title}
              onChange={ubah("title")}
              maxLength={200}
              placeholder="Judul buku/jurnal/artikel"
              aria-label="Judul sumber"
              className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <input
              value={form.page}
              onChange={ubah("page")}
              maxLength={20}
              placeholder="Halaman (opsional)"
              aria-label="Halaman"
              className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <input
              value={form.source}
              onChange={ubah("source")}
              maxLength={200}
              placeholder="Penerbit/jurnal/situs (opsional)"
              aria-label="Sumber"
              className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <input
              value={form.url}
              onChange={ubah("url")}
              maxLength={500}
              placeholder="https://... (opsional)"
              aria-label="Tautan kutipan"
              className="field px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <select
              value={form.chapter}
              onChange={ubah("chapter")}
              aria-label="Bab kutipan"
              className="field px-3 py-1.5 text-sm text-slate-800"
            >
              {Object.entries(CHAPTERS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <NeuButton type="submit" disabled={busy}>
            {busy ? "Menyimpan…" : "Simpan kutipan"}
          </NeuButton>
        </form>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik proyek yang bisa menambah atau menghapus kutipan.</p>
      )}

      {editKey && (
        <div className="mt-4 border-t border-white/60 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Impor referensi (BibTeX / RIS)
          </p>
          <textarea
            value={imporTeks}
            onChange={(e) => setImporTeks(e.target.value)}
            rows={3}
            placeholder={"@article{sugiyono2020,\n  author = {Sugiyono},\n  year = {2020},\n  title = {Metode Penelitian Kuantitatif}\n}"}
            aria-label="Teks BibTeX atau RIS"
            className="field mt-2 w-full resize-y px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <NeuButton onClick={imporReferensi} disabled={imporBusy}>
              {imporBusy ? "Mengimpor…" : "Impor referensi"}
            </NeuButton>
            <label className="neu-btn inline-flex cursor-pointer items-center px-3.5 py-2 text-sm font-semibold text-slate-700">
              <input
                type="file"
                accept=".bib,.ris,.txt,text/plain"
                onChange={bacaFileReferensi}
                aria-label="Unggah file BibTeX atau RIS"
                className="sr-only"
              />
              Pilih file .bib / .ris
            </label>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              value={doi}
              onChange={(e) => setDoi(e.target.value)}
              maxLength={300}
              placeholder="DOI (mis. 10.1037/0033-295X.84.2.191)"
              aria-label="DOI referensi"
              className="field min-w-0 flex-1 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <NeuButton onClick={ambilDoi} disabled={doiBusy || !doi.trim()}>
              {doiBusy ? "Mengambil…" : "Ambil dari DOI"}
            </NeuButton>
          </div>
        </div>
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

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/60 pt-4">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          Gaya sitasi
          <select
            value={gaya}
            onChange={(e) => setGaya(e.target.value)}
            aria-label="Gaya sitasi"
            className="field px-2 py-1 text-sm text-slate-800"
          >
            {Object.entries(GAYA).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          Pustaka bab
          <select
            value={babFilter}
            onChange={(e) => setBabFilter(e.target.value)}
            aria-label="Filter bab pustaka"
            className="field px-2 py-1 text-sm text-slate-800"
          >
            <option value="semua">Semua</option>
            {Object.entries(CHAPTERS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {tampil.length > 0 && (
          <NeuButton onClick={salinDaftar}>Salin daftar pustaka ({GAYA[gaya]})</NeuButton>
        )}
        {quotes.length > 0 && (
          <>
            <NeuButton onClick={salinBibTeX}>Salin BibTeX</NeuButton>
            <NeuButton onClick={unduhBibTeX}>Unduh .bib</NeuButton>
          </>
        )}
      </div>

      <ul className="mt-4 space-y-2">
        {tampil.map((q) => (
          <li key={q.id} className="neu p-3">
            <div className="flex items-start justify-between gap-3">
              <blockquote className={`min-w-0 pl-3 ${q.text ? "border-l-2 border-indigo-300" : ""}`}>
                {q.text && <p className="text-sm leading-relaxed text-slate-800">{q.text}</p>}
                <p className={`text-xs text-slate-500 ${q.text ? "mt-1" : ""}`}>
                  {q.author} ({q.year}) · {q.title}
                  {q.page ? ` · hlm. ${q.page}` : ""}
                  {q.source ? ` · ${q.source}` : ""}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Badge tone="indigo">{CHAPTERS[q.chapter ?? "umum"] ?? q.chapter}</Badge>
                  {editKey ? (
                    <select
                      value={q.chapter ?? "umum"}
                      onChange={(e) => ubahBab(q, e.target.value)}
                      disabled={babBusy === q.id}
                      aria-label={`Ubah bab kutipan ${q.title}`}
                      className="field px-2 py-0.5 text-xs text-slate-700"
                    >
                      {Object.entries(CHAPTERS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => salinSitasi(q)}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Salin sitasi {sitasiDalamTeks(quotes, q, gaya)}
                  </button>
                </div>
              </blockquote>
              <div className="flex shrink-0 items-center gap-2">
                {q.url && (
                  <a
                    href={q.url}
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
                    onClick={() => hapus(q)}
                    disabled={hapusBusy === q.id}
                    className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    {hapusBusy === q.id ? "Menghapus…" : "Hapus"}
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
        {!tampil.length && (
          <li className="text-sm text-slate-500">
            {quotes.length ? "Tidak ada kutipan di bab ini." : "Belum ada kutipan."}
          </li>
        )}
      </ul>

      <div className="mt-4 border-t border-white/60 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <NeuButton onClick={cekSitasi} disabled={sitasiBusy}>
            {sitasiBusy ? "Memeriksa…" : "Cek sitasi di PDF"}
          </NeuButton>
          {sitasi && (
            <span className="text-xs text-slate-500">
              {sitasi.jumlahSitasi} sitasi dikenali di PDF, dibandingkan dengan daftar pustaka di panel ini.
            </span>
          )}
        </div>
        {sitasiErr && (
          <div className="mt-3">
            <Notice>{sitasiErr}</Notice>
          </div>
        )}
        {sitasi && (
          <div className="mt-3 space-y-3">
            {sitasi.tanpaEntri.length === 0 && sitasi.takDikutip.length === 0 && sitasi.jumlahSitasi > 0 && (
              <Notice tone="info">Semua sitasi di PDF cocok dengan daftar pustaka.</Notice>
            )}
            {sitasi.tanpaEntri.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Dikutip di PDF tapi belum ada di daftar pustaka ({sitasi.tanpaEntri.length})
                </p>
                <ul className="mt-1 space-y-1 text-sm text-slate-800">
                  {sitasi.tanpaEntri.map((x) => (
                    <li key={`${x.author}-${x.year}`} className="neu p-2">
                      {x.author} ({x.year}) · {x.jumlah}× ·{" "}
                      {x.sumber.map((s) => `${s.title} hlm. ${s.page}`).join(", ")}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {sitasi.takDikutip.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Ada di daftar pustaka tapi belum dikutip di PDF ({sitasi.takDikutip.length})
                </p>
                <ul className="mt-1 space-y-1 text-sm text-slate-800">
                  {sitasi.takDikutip.map((x) => (
                    <li key={`${x.author}-${x.year}`} className="neu p-2">
                      {x.author} ({x.year}). {x.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {sitasi.jumlahSitasi === 0 && sitasi.takDikutip.length === 0 && (
              <p className="text-sm text-slate-500">
                Tidak ada sitasi berpola (Penulis, Tahun) atau Penulis (Tahun) yang dikenali di PDF.
              </p>
            )}
          </div>
        )}
      </div>
    </GlassCard>
  );
}
