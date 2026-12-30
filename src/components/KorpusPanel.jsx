"use client";

import { useEffect, useState } from "react";
import { FiExternalLink, FiLink, FiMessageSquare, FiRefreshCw, FiSave, FiSearch, FiTable, FiTrash2 } from "react-icons/fi";
import { SOURCES } from "@/lib/tautan.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle, PrimaryButton } from "./ui.jsx";
import { toast, useKonfirmasi } from "./umpan.jsx";

const NADA = { youtube: "red", tiktok: "slate", x: "cyan", manual: "green", web: "indigo" };

export default function KorpusPanel({ projectId, korpus, editKey, onChanged, onDataset }) {
  const [urls, setUrls] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [komentarBusy, setKomentarBusy] = useState("");
  const [ytQ, setYtQ] = useState("");
  const [ytBusy, setYtBusy] = useState(false);
  const [ytHasil, setYtHasil] = useState([]);
  const [ytTambah, setYtTambah] = useState("");
  const [gagal, setGagal] = useState([]);
  const [drafts, setDrafts] = useState({});
  const { konfirmasi, dialog } = useKonfirmasi();

  useEffect(() => {
    const next = {};
    for (const k of korpus) next[k.id] = k.body ?? "";
    setDrafts(next);
  }, [korpus]);

  async function cariVideoYoutube() {
    setErr("");
    setNote("");
    const q = ytQ.trim();
    if (q.length < 2) {
      setErr("Kata kunci YouTube minimal 2 karakter.");
      return;
    }
    setYtBusy(true);
    setYtHasil([]);
    try {
      const res = await fetch(`/api/youtube/cari?q=${encodeURIComponent(q)}&limit=6`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mencari video YouTube.");
        return;
      }
      const hasil = Array.isArray(data.hasil) ? data.hasil : [];
      setYtHasil(hasil);
      if (!hasil.length) setNote("Tidak ada video yang cocok. Coba kata kunci lain.");
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setYtBusy(false);
    }
  }

  async function tambahVideoYoutube(v) {
    setErr("");
    setNote("");
    setYtTambah(v.videoId);
    try {
      const res = await fetch(`/api/projects/${projectId}/korpus/ambil`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, urls: [v.url] }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.gagal?.[0]?.alasan || data.error || "Gagal menambahkan video ke korpus.");
        return;
      }
      setYtHasil((prev) => prev.filter((x) => x.videoId !== v.videoId));
      setNote(`Video ditambahkan ke korpus: ${v.title}`);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setYtTambah("");
    }
  }

  async function ambil() {
    setErr("");
    setNote("");
    setGagal([]);
    const daftar = urls
      .split(/\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!daftar.length) {
      setErr("Tempel minimal satu tautan YouTube, TikTok, X, atau artikel web.");
      return;
    }
    if (daftar.length > 10) {
      setErr("Maksimal 10 tautan sekali ambil.");
      return;
    }
    setBusy("ambil");
    try {
      const res = await fetch(`/api/projects/${projectId}/korpus/ambil`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, urls: daftar }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGagal(Array.isArray(data.gagal) ? data.gagal : []);
        setErr(data.error || "Gagal mengambil tautan.");
        return;
      }
      setGagal(Array.isArray(data.gagal) ? data.gagal : []);
      setNote(`${data.created?.length ?? 0} tautan ditambahkan ke korpus.`);
      setUrls("");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy("");
    }
  }

  async function ambilKomentar(k) {
    setErr("");
    setNote("");
    setGagal([]);
    setKomentarBusy(k.id);
    try {
      const res = await fetch(`/api/projects/${projectId}/korpus/komentar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, url: k.url, maks: 50 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengambil komentar.");
        return;
      }
      setNote(`${data.created} komentar dari "${data.videoTitle}" ditambahkan ke korpus.`);
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setKomentarBusy("");
    }
  }

  async function simpanTeks(k) {
    setErr("");
    setNote("");
    setBusy(k.id);
    try {
      const res = await fetch(`/api/korpus/${k.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, body: drafts[k.id] ?? "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan teks korpus.");
        return;
      }
      setNote("Teks korpus tersimpan.");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy("");
    }
  }

  async function hapus(k) {
    if (!(await konfirmasi("Teks dan metadata item korpus ini akan dihapus.", { judul: "Hapus item korpus?", label: "Hapus" }))) return;
    setErr("");
    setNote("");
    setBusy(k.id);
    try {
      const res = await fetch(`/api/korpus/${k.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menghapus item korpus.");
        return;
      }
      toast("Item korpus dihapus.", {
        aksi: "Urungkan",
        onAksi: async () => {
          const ulang = await fetch(`/api/projects/${projectId}/korpus`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              editKey,
              items: [{ url: k.url, source: k.source, author: k.author ?? "", title: k.title ?? "", body: k.body ?? "" }],
            }),
          });
          if (!ulang.ok) {
            setErr("Gagal mengurungkan hapus item korpus.");
            return;
          }
          await onChanged();
        },
      });
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy("");
    }
  }

  function jadikanDataset() {
    const dataset = {
      name: "korpus",
      columns: [
        { name: "sumber", type: "string" },
        { name: "penulis", type: "string" },
        { name: "judul", type: "string" },
        { name: "teks", type: "string" },
        { name: "tanggal", type: "string" },
      ],
      rows: korpus.map((k) => ({
        sumber: SOURCES[k.source] ?? k.source,
        penulis: k.author ?? "",
        judul: k.title ?? "",
        teks: k.body ?? "",
        tanggal: new Date(k.createdAt).toISOString().slice(0, 10),
      })),
    };
    onDataset(dataset);
  }

  return (
    <GlassCard>
      <PanelTitle hint="Tempel tautan YouTube, TikTok, X, atau artikel/jurnal web (satu per baris, maks. 10), atau cari video YouTube langsung di bawah (tanpa API key). Server mengambil judul, penulis, caption/teks post, dan isi artikel HTML; halaman lokal/privat ditolak. Transkrip panjang YouTube bisa ditarik lewat CLI Python di README.">
        <span className="inline-flex items-center gap-2">
          <FiLink className="h-4 w-4 text-indigo-600" /> Korpus
        </span>
      </PanelTitle>

      {editKey ? (
        <div className="space-y-3">
          <div className="space-y-2">
            <textarea
              value={urls}
              onChange={(e) => setUrls(e.target.value)}
              rows={3}
              placeholder={"https://youtu.be/...\nhttps://x.com/user/status/...\nhttps://www.tiktok.com/@user/video/...\nhttps://contoh.id/artikel-ilmiah"}
              aria-label="Tautan korpus"
              className="field w-full resize-y px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <NeuButton onClick={ambil} disabled={busy === "ambil"}>
              <FiRefreshCw className="mr-1 inline h-3.5 w-3.5" />
              {busy === "ambil" ? "Mengambil…" : "Ambil teks"}
            </NeuButton>
          </div>
          <div className="border-t border-white/60 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Cari video YouTube</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                value={ytQ}
                onChange={(e) => setYtQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    cariVideoYoutube();
                  }
                }}
                maxLength={120}
                placeholder="Kata kunci, mis. metode penelitian kuantitatif"
                aria-label="Kata kunci video YouTube"
                className="field min-w-0 flex-1 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
              />
              <NeuButton onClick={cariVideoYoutube} disabled={ytBusy || ytQ.trim().length < 2}>
                <FiSearch className="mr-1 inline h-3.5 w-3.5" />
                {ytBusy ? "Mencari…" : "Cari video"}
              </NeuButton>
            </div>
            {ytHasil.length > 0 && (
              <ul className="mt-2 space-y-2">
                {ytHasil.map((v) => (
                  <li key={v.videoId} className="neu flex flex-wrap items-start justify-between gap-2 p-3 text-xs">
                    <div className="min-w-0 flex-1">
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-words font-semibold text-slate-800 hover:underline"
                      >
                        {v.title}
                      </a>
                      <p className="mt-0.5 text-slate-500">
                        {[v.author, v.durasi, v.views, v.published].filter(Boolean).join(" · ")}
                      </p>
                      {v.deskripsi && <p className="mt-1 text-slate-500">{v.deskripsi}</p>}
                    </div>
                    <NeuButton onClick={() => tambahVideoYoutube(v)} disabled={ytTambah === v.videoId}>
                      {ytTambah === v.videoId ? "Menambah…" : "Tambah ke korpus"}
                    </NeuButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-600">Hanya pemilik atau kolaborator yang bisa menambah korpus.</p>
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
      {gagal.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-amber-800">
          {gagal.map((g, i) => (
            <li key={i} className="neu p-2">
              <span className="break-all">{g.url}</span> — {g.alasan}
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-4 space-y-3">
        {korpus.map((k) => (
          <li key={k.id} className="neu p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={NADA[k.source] ?? "indigo"}>{SOURCES[k.source] ?? k.source}</Badge>
                  <span className="break-words text-sm font-semibold text-slate-900">
                    {k.title || "(tanpa judul)"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {k.author ? `${k.author} · ` : ""}
                  {new Date(k.createdAt).toLocaleDateString("id-ID")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <a
                  href={k.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <FiExternalLink className="h-3 w-3" /> Buka
                </a>
                {editKey && k.source === "youtube" && !(k.title ?? "").startsWith("Komentar: ") && (
                  <button
                    type="button"
                    onClick={() => ambilKomentar(k)}
                    disabled={komentarBusy === k.id}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-50"
                  >
                    <FiMessageSquare className="h-3 w-3" />
                    {komentarBusy === k.id ? "Mengambil komentar…" : "Ambil komentar"}
                  </button>
                )}
                {editKey && (
                  <button
                    type="button"
                    onClick={() => hapus(k)}
                    disabled={busy === k.id}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    <FiTrash2 className="h-3 w-3" /> {busy === k.id ? "Memproses…" : "Hapus"}
                  </button>
                )}
              </div>
            </div>

            {editKey ? (
              <div className="mt-2">
                <textarea
                  value={drafts[k.id] ?? ""}
                  onChange={(e) => setDrafts((d) => ({ ...d, [k.id]: e.target.value }))}
                  rows={3}
                  maxLength={20000}
                  placeholder="Tempel transkrip/caption/teks di sini…"
                  aria-label={`Teks korpus ${k.title || k.url}`}
                  className="field w-full resize-y px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400"
                />
                <div className="mt-1.5">
                  <NeuButton onClick={() => simpanTeks(k)} disabled={busy === k.id} className="!px-3 !py-1.5 text-xs">
                    <FiSave className="mr-1 inline h-3 w-3" />
                    {busy === k.id ? "Menyimpan…" : "Simpan teks"}
                  </NeuButton>
                </div>
              </div>
            ) : (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {k.body || "Belum ada teks."}
              </p>
            )}
          </li>
        ))}
        {!korpus.length && <li className="text-sm text-slate-500">Belum ada item korpus.</li>}
      </ul>

      {korpus.length > 0 && (
        <div className="mt-4">
          <PrimaryButton onClick={jadikanDataset}>
            <FiTable className="mr-1 inline h-4 w-4" /> Jadikan CSV di Data ({korpus.length})
          </PrimaryButton>
        </div>
      )}
      {dialog}
    </GlassCard>
  );
}
