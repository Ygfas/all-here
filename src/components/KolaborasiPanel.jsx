"use client";

import { useCallback, useEffect, useState } from "react";
import { copyText } from "@/lib/local.js";
import { TARGETS, labelPeran, labelTarget, linkAkses, ringkasKomentar } from "@/lib/kolab.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";
import { toast, useKonfirmasi } from "./umpan.jsx";

const tanggal = (ms) =>
  new Date(ms).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

const TONE_PERAN = { pemilik: "indigo", dosen: "cyan", editor: "amber" };

export default function KolaborasiPanel({
  projectId,
  comments = [],
  activity = [],
  editKey,
  isOwner,
  dosenToken,
  shareRole,
  shareLabel,
  onChanged,
}) {
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState("umum");
  const [body, setBody] = useState("");
  const [shares, setShares] = useState([]);
  const [roleShare, setRoleShare] = useState("dosen");
  const [masaHari, setMasaHari] = useState("0");
  const [labelShare, setLabelShare] = useState("");
  const [linkBaru, setLinkBaru] = useState(null);
  const { konfirmasi, dialog } = useKonfirmasi();

  const kunciKomentar = editKey ?? dosenToken;
  const bisaKomentar = Boolean(kunciKomentar);
  const ringkas = ringkasKomentar(comments);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const muatShares = useCallback(async () => {
    if (!isOwner || !editKey) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/shares?editKey=${encodeURIComponent(editKey)}`);
      if (!res.ok) return;
      const data = await res.json();
      setShares(data.shares ?? []);
    } catch {
      // abaikan; daftar share dimuat ulang saat aksi berikutnya
    }
  }, [projectId, editKey, isOwner]);

  useEffect(() => {
    muatShares();
  }, [muatShares, comments.length, activity.length]);

  async function minta(url, method, payload) {
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Permintaan gagal.");
        return null;
      }
      return data;
    } catch {
      setErr("Tidak bisa menghubungi server.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function kirimKomentar(e) {
    e.preventDefault();
    const isi = body.trim();
    if (!isi) {
      setErr("Komentar wajib diisi.");
      return;
    }
    const data = await minta(`/api/projects/${projectId}/comments`, "POST", {
      editKey: editKey ?? undefined,
      shareToken: dosenToken ?? undefined,
      target,
      body: isi,
    });
    if (data) {
      setBody("");
      await onChanged();
    }
  }

  async function toggleResolved(c) {
    const data = await minta(`/api/comments/${c.id}`, "PATCH", {
      editKey: editKey ?? undefined,
      shareToken: dosenToken ?? undefined,
      resolved: !c.resolved,
    });
    if (data) await onChanged();
  }

  async function hapusKomentar(c) {
    if (!(await konfirmasi("Komentar ini akan dihapus dari diskusi.", { judul: "Hapus komentar?", label: "Hapus" }))) return;
    const data = await minta(`/api/comments/${c.id}`, "DELETE", { editKey });
    if (data) {
      toast("Komentar dihapus.", {
        aksi: "Urungkan",
        onAksi: async () => {
          const ulang = await minta(`/api/projects/${projectId}/comments`, "POST", {
            editKey: editKey ?? undefined,
            shareToken: dosenToken ?? undefined,
            target: c.target,
            body: c.body,
          });
          if (ulang) await onChanged();
        },
      });
      await onChanged();
    }
  }

  async function buatShare(e) {
    e.preventDefault();
    setNote("");
    const data = await minta(`/api/projects/${projectId}/shares`, "POST", {
      editKey,
      role: roleShare,
      label: labelShare.trim(),
      masaHari: Number(masaHari),
    });
    if (data) {
      setLinkBaru({ token: data.token, role: data.role, label: data.label, expiresAt: data.expiresAt });
      setNote(`Link ${labelPeran(data.role)} dibuat. Salin sekarang — token hanya ditampilkan sekali.`);
      setLabelShare("");
      await muatShares();
      await onChanged();
    }
  }

  async function salinShare(s) {
    const ok = await copyText(linkAkses(origin, projectId, s.token));
    setNote(ok ? `Link ${labelPeran(s.role)}${s.label ? ` (${s.label})` : ""} tersalin.` : "Gagal menyalin. Salin manual.");
    setTimeout(() => setNote(""), 3000);
  }

  async function cabutShare(s) {
    const data = await minta(`/api/shares/${s.token}`, "PATCH", { editKey, revoked: !s.revoked });
    if (data) {
      await muatShares();
      await onChanged();
    }
  }

  async function hapusShare(s) {
    if (
      !(await konfirmasi("Pemilik link tidak bisa membuka lagi.", {
        judul: `Hapus link akses untuk “${s.label || labelPeran(s.role)}”?`,
        label: "Hapus",
      }))
    )
      return;
    const data = await minta(`/api/shares/${s.token}`, "DELETE", { editKey });
    if (data) {
      toast("Link akses dihapus.");
      await muatShares();
      await onChanged();
    }
  }

  return (
    <GlassCard>
      <PanelTitle hint="Pembimbing (link dosen) bisa membaca semua isi proyek dan memberi komentar tanpa akun; kolaborator bisa ikut mengubah seperti pemilik. Semua akses bisa dicabut kapan saja.">
        Kolaborasi
      </PanelTitle>

      {err && (
        <div className="mb-3">
          <Notice>{err}</Notice>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Komentar &amp; koreksi</h3>
            <Badge tone={ringkas.terbuka ? "amber" : "slate"}>{ringkas.terbuka} terbuka</Badge>
          </div>

          <ul className="mt-3 space-y-2">
            {comments.map((c) => (
              <li key={c.id} className="neu p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={TONE_PERAN[c.authorRole] ?? "slate"}>
                    {labelPeran(c.authorRole)}
                    {c.authorName ? ` · ${c.authorName}` : ""}
                  </Badge>
                  <Badge tone="slate">{labelTarget(c.target)}</Badge>
                  {c.resolved && <Badge tone="green">Selesai</Badge>}
                  <span className="text-xs text-slate-400">{tanggal(c.createdAt)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{c.body}</p>
                {(bisaKomentar || Boolean(editKey)) && (
                  <div className="mt-2 flex flex-wrap gap-3">
                    {bisaKomentar && (
                      <button
                        type="button"
                        onClick={() => toggleResolved(c)}
                        disabled={busy}
                        className="text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-50"
                      >
                        {c.resolved ? "Buka lagi" : "Tandai selesai"}
                      </button>
                    )}
                    {editKey && (
                      <button
                        type="button"
                        onClick={() => hapusKomentar(c)}
                        disabled={busy}
                        className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
            {!comments.length && (
              <li className="neu p-3 text-sm text-slate-500">Belum ada komentar dari pembimbing atau kolaborator.</li>
            )}
          </ul>

          {bisaKomentar ? (
            <form onSubmit={kirimKomentar} className="neu-inset mt-3 p-3">
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-xs font-semibold text-slate-600">
                  Bagian
                  <select
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    aria-label="Bagian komentar"
                    className="field mt-1 block px-2 py-1.5 text-sm"
                  >
                    {Object.entries(TARGETS).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Tulis komentar, pertanyaan, atau koreksi…"
                aria-label="Komentar baru"
                className="field mt-2 w-full px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
              />
              <div className="mt-2">
                <NeuButton type="submit" disabled={busy}>
                  {busy ? "Mengirim…" : "Kirim komentar"}
                </NeuButton>
              </div>
            </form>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Hanya pemilik, kolaborator, atau pembimbing (link dosen) yang bisa menambah komentar.
            </p>
          )}

          <div className="mt-5 border-t border-white/60 pt-4">
            <h3 className="text-sm font-bold text-slate-900">Aktivitas terbaru</h3>
            <ul className="mt-2 space-y-1.5">
              {activity.map((a) => (
                <li key={a.id} className="break-words text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    {labelPeran(a.actorRole)}
                    {a.actorName ? ` ${a.actorName}` : ""}
                  </span>{" "}
                  {a.aksi} · <span className="text-slate-400">{tanggal(a.createdAt)}</span>
                </li>
              ))}
              {!activity.length && <li className="text-xs text-slate-500">Belum ada aktivitas tercatat.</li>}
            </ul>
          </div>
        </section>

        <section className="min-w-0 lg:col-span-5">
          {isOwner ? (
            <>
              <h3 className="text-sm font-bold text-slate-900">Bagikan akses</h3>
              <p className="mt-1 text-xs text-slate-500">
                Link pembimbing: baca semua + komentar. Link kolaborator: bisa mengubah isi proyek seperti pemilik.
              </p>
              <form onSubmit={buatShare} className="neu-inset mt-3 p-3">
                <label className="block text-xs font-semibold text-slate-600">
                  Peran
                  <select
                    value={roleShare}
                    onChange={(e) => setRoleShare(e.target.value)}
                    aria-label="Peran akses"
                    className="field mt-1 block w-full px-2 py-1.5 text-sm"
                  >
                    <option value="dosen">Pembimbing (baca + komentar)</option>
                    <option value="editor">Kolaborator (ikut edit)</option>
                  </select>
                </label>
                <label className="mt-2 block text-xs font-semibold text-slate-600">
                  Masa berlaku link
                  <select
                    value={masaHari}
                    onChange={(e) => setMasaHari(e.target.value)}
                    aria-label="Masa berlaku link"
                    className="field mt-1 block w-full px-2 py-1.5 text-sm"
                  >
                    <option value="0">Permanen</option>
                    <option value="7">7 hari</option>
                    <option value="30">30 hari</option>
                    <option value="90">90 hari</option>
                  </select>
                </label>
                <label className="mt-2 block text-xs font-semibold text-slate-600">
                  Nama label
                  <input
                    value={labelShare}
                    onChange={(e) => setLabelShare(e.target.value)}
                    maxLength={60}
                    placeholder="mis. Pak Budi"
                    aria-label="Nama penerima akses"
                    className="field mt-1 w-full px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400"
                  />
                </label>
                <div className="mt-2">
                  <NeuButton type="submit" disabled={busy}>
                    Buat link akses
                  </NeuButton>
                </div>
              </form>
              {note && (
                <div className="mt-2">
                  <Notice tone="info">{note}</Notice>
                </div>
              )}
              {linkBaru && (
                <div className="neu-inset mt-2 p-3">
                  <p className="text-xs font-semibold text-slate-600">
                    Link {labelPeran(linkBaru.role)}
                    {linkBaru.label ? ` · ${linkBaru.label}` : ""}
                    {linkBaru.expiresAt ? ` (berlaku s.d. ${tanggal(linkBaru.expiresAt)})` : " (permanen)"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <input
                      readOnly
                      value={linkAkses(origin, projectId, linkBaru.token)}
                      aria-label="Link akses baru"
                      className="field min-w-0 flex-1 px-2 py-1 text-xs text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => salinShare(linkBaru)}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Salin link
                    </button>
                    <button
                      type="button"
                      onClick={() => setLinkBaru(null)}
                      className="text-xs font-semibold text-slate-500 hover:underline"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              )}
              <p className="mt-2 text-xs text-slate-500">
                Demi keamanan, server hanya menyimpan hash token: link hanya tampil sekali saat dibuat. Kalau lupa,
                buat link baru lalu cabut yang lama.
              </p>
              <ul className="mt-3 space-y-2">
                {shares.map((s) => {
                  const kedaluwarsa = s.expiresAt != null && s.expiresAt <= Date.now();
                  return (
                  <li key={s.token} className="neu p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
                        {s.label || "(tanpa nama)"}
                      </span>
                      <Badge tone={s.role === "dosen" ? "cyan" : "amber"}>{labelPeran(s.role)}</Badge>
                      <Badge tone={s.revoked ? "red" : kedaluwarsa ? "amber" : "green"}>
                        {s.revoked ? "Dicabut" : kedaluwarsa ? "Kedaluwarsa" : "Aktif"}
                      </Badge>
                      {s.expiresAt != null && !s.revoked && (
                        <Badge tone="slate">s.d. {tanggal(s.expiresAt)}</Badge>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => cabutShare(s)}
                        disabled={busy}
                        className="text-xs font-semibold text-slate-600 hover:underline disabled:opacity-50"
                      >
                        {s.revoked ? "Aktifkan" : "Cabut"}
                      </button>
                      <button
                        type="button"
                        onClick={() => hapusShare(s)}
                        disabled={busy}
                        className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                  );
                })}
                {!shares.length && (
                  <li className="neu p-3 text-sm text-slate-500">Belum ada link akses. Buat satu untuk dosen pembimbing.</li>
                )}
              </ul>
            </>
          ) : (
            <div className="neu p-3">
              <h3 className="text-sm font-bold text-slate-900">Mode {labelPeran(shareRole === "dosen" ? "dosen" : shareRole === "editor" ? "editor" : null)}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {shareRole === "dosen"
                  ? "Kamu membuka proyek lewat link pembimbing: semua isi bisa dibaca dan komentar bisa ditambah/ditandai selesai."
                  : "Kamu membuka proyek lewat link pembimbing atau pengunjung: isi proyek bisa dibaca saja."}
                {shareLabel ? ` Label akses: ${shareLabel}.` : ""} Pengaturan link akses hanya bisa dilakukan pemilik proyek.
              </p>
            </div>
          )}
        </section>
      </div>
      {dialog}
    </GlassCard>
  );
}
