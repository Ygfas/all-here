"use client";

import { useState } from "react";
import { kunciJudul, parseTautan, petaCatatan } from "@/lib/catatan.js";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle } from "./ui.jsx";
import { toast, useKonfirmasi } from "./umpan.jsx";

const KOSONG = { title: "", body: "" };

function potong(s, n = 120) {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
}

function Peta({ peta, aktifId, onPilih }) {
  const n = peta.simpul.length;
  const W = 800;
  const H = 420;
  const cx = W / 2;
  const cy = H / 2;
  const R = n <= 1 ? 0 : Math.min(170, 70 + n * 10);
  const pos = new Map();
  peta.simpul.forEach((s, i) => {
    const sudut = n <= 1 ? 0 : (2 * Math.PI * i) / n - Math.PI / 2;
    pos.set(s.id, { x: cx + R * Math.cos(sudut), y: cy + R * Math.sin(sudut) });
  });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-2 w-full max-w-full"
      role="img"
      aria-label={`Peta ${n} catatan dan ${peta.sisi.length} tautan`}
    >
      {peta.sisi.map((e, i) => {
        const a = pos.get(e.dari);
        const b = pos.get(e.ke);
        const aktif = aktifId && (e.dari === aktifId || e.ke === aktifId);
        return (
          <line
            key={i}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={aktif ? "#4f46e5" : "#a5b4fc"}
            strokeWidth={aktif ? 2.5 : 1.5}
            opacity={aktif ? 0.9 : 0.6}
          />
        );
      })}
      {peta.simpul.map((s) => {
        const p = pos.get(s.id);
        const aktif = aktifId === s.id;
        return (
          <g
            key={s.id}
            role="button"
            tabIndex={0}
            onClick={() => onPilih(s.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPilih(s.id);
              }
            }}
            style={{ cursor: "pointer" }}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={aktif ? 15 : 11}
              fill={aktif ? "#4f46e5" : "#ffffff"}
              stroke="#4f46e5"
              strokeWidth="2"
            />
            <text x={p.x} y={p.y + 28} textAnchor="middle" fill="#334155" style={{ fontSize: 12, fontWeight: 600 }}>
              {potong(s.judul, 24)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function NotesPanel({ projectId, notes = [], editKey, onChanged }) {
  const [aktifId, setAktifId] = useState(null);
  const [mode, setMode] = useState("view");
  const [draft, setDraft] = useState(KOSONG);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const { konfirmasi, dialog } = useKonfirmasi();

  const peta = petaCatatan(notes);
  const aktif = notes.find((n) => n.id === aktifId) ?? null;
  const simpulMap = new Map(peta.simpul.map((s) => [s.id, s]));
  const judulById = new Map(notes.map((n) => [n.id, n.title]));
  const judulByKey = new Map(notes.map((n) => [kunciJudul(n.title), n]));

  function pilih(id) {
    setAktifId(id);
    setMode("view");
    setErr("");
  }

  function baru() {
    setAktifId(null);
    setDraft(KOSONG);
    setMode("baru");
    setErr("");
  }

  function ubah(n) {
    setDraft({ title: n.title, body: n.body });
    setMode("edit");
    setErr("");
  }

  async function kirim(e) {
    e.preventDefault();
    setErr("");
    const title = draft.title.trim();
    if (!title) {
      setErr("Judul catatan wajib diisi.");
      return;
    }
    setBusy(true);
    try {
      const res =
        mode === "baru"
          ? await fetch(`/api/projects/${projectId}/notes`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ editKey, title, body: draft.body }),
            })
          : await fetch(`/api/notes/${aktifId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ editKey, title, body: draft.body }),
            });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan catatan.");
        return;
      }
      if (mode === "baru") setAktifId(data.id);
      setMode("view");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function hapus(n) {
    if (!(await konfirmasi("Isi catatan ikut terhapus.", { judul: `Hapus catatan “${n.title}”?`, label: "Hapus" }))) return;
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(`/api/notes/${n.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menghapus catatan.");
        return;
      }
      setAktifId(null);
      setMode("view");
      toast("Catatan dihapus.", {
        aksi: "Urungkan",
        onAksi: async () => {
          const ulang = await fetch(`/api/projects/${projectId}/notes`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ editKey, title: n.title, body: n.body ?? "" }),
          });
          if (!ulang.ok) {
            setErr("Gagal mengurungkan hapus catatan.");
            return;
          }
          await onChanged();
        },
      });
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function buatDariJudul(judul) {
    if (!editKey) return;
    setErr("");
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, title: judul.slice(0, 120), body: "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal membuat catatan.");
        return;
      }
      setAktifId(data.id);
      setMode("view");
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  function bukaTautan(judul) {
    const target = judulByKey.get(kunciJudul(judul));
    if (target) pilih(target.id);
    else if (editKey) buatDariJudul(judul);
  }

  function renderIsi(teks) {
    return String(teks ?? "")
      .split(/(\[\[[^\[\]]{1,80}\]\])/g)
      .map((bagian, i) => {
        const m = bagian.match(/^\[\[([^\[\]]{1,80})\]\]$/);
        if (!m) return <span key={i}>{bagian}</span>;
        const judul = m[1].trim();
        const ada = judulByKey.has(kunciJudul(judul));
        return (
          <button
            key={i}
            type="button"
            onClick={() => bukaTautan(judul)}
            title={ada ? "Buka catatan" : editKey ? "Buat catatan ini" : "Belum ada catatan"}
            className={`font-semibold underline decoration-dotted underline-offset-2 ${
              ada ? "text-indigo-600 hover:text-indigo-800" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {judul}
          </button>
        );
      });
  }

  return (
    <GlassCard>
      <PanelTitle hint="Catatan bebas dengan tautan [[Judul Catatan]] seperti Obsidian. Backlink dan peta hubungan membantu brainstorming; tautan ke judul yang belum ada bisa dibuat sekali klik.">
        Catatan
      </PanelTitle>

      {err && (
        <div className="mb-3">
          <Notice>{err}</Notice>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          {editKey && (
            <NeuButton onClick={baru} className="mb-3">
              + Catatan baru
            </NeuButton>
          )}
          <ul className="space-y-2">
            {notes.map((n) => {
              const s = simpulMap.get(n.id);
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => pilih(n.id)}
                    aria-current={aktifId === n.id ? "true" : undefined}
                    className={`neu w-full p-3 text-left ${aktifId === n.id ? "ring-2 ring-indigo-400" : ""}`}
                  >
                    <span className="block truncate text-sm font-semibold text-slate-800">{n.title}</span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">{potong(n.body, 70) || "(kosong)"}</span>
                    {s && (s.tautanKeluar.length > 0 || s.tautanMasuk.length > 0) && (
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        <Badge tone="indigo">{s.tautanKeluar.length} keluar</Badge>
                        <Badge tone="cyan">{s.tautanMasuk.length} masuk</Badge>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
            {!notes.length && (
              <li className="text-sm text-slate-500">
                Belum ada catatan. {editKey ? "Mulai dari tombol “+ Catatan baru”." : ""}
              </li>
            )}
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-8">
          {mode === "baru" || mode === "edit" ? (
            <form onSubmit={kirim} className="neu-inset p-4">
              <input
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                maxLength={120}
                placeholder="Judul catatan"
                aria-label="Judul catatan"
                className="field w-full px-3 py-2 text-sm font-semibold text-slate-800 placeholder:text-slate-400"
              />
              <textarea
                value={draft.body}
                onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
                rows={10}
                maxLength={20000}
                placeholder={"Tulis ide atau ringkasan di sini…\nTautkan catatan lain dengan [[Judul Catatan]]."}
                aria-label="Isi catatan"
                className="field mt-2 w-full resize-y px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
              />
              <p className="mt-1 text-xs text-slate-500">Tautan dikenali: {parseTautan(draft.body).length}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <NeuButton type="submit" disabled={busy}>
                  {busy ? "Menyimpan…" : "Simpan catatan"}
                </NeuButton>
                <button
                  type="button"
                  onClick={() => setMode("view")}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Batal
                </button>
              </div>
            </form>
          ) : aktif ? (
            <article className="neu p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="min-w-0 break-words text-base font-bold text-slate-900">{aktif.title}</h3>
                {editKey && (
                  <div className="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => ubah(aktif)}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => hapus(aktif)}
                      disabled={busy}
                      className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">
                {aktif.body ? renderIsi(aktif.body) : <span className="text-slate-400">(belum ada isi)</span>}
              </p>
              <div className="mt-4 space-y-2 border-t border-white/60 pt-3 text-sm">
                {(() => {
                  const s = simpulMap.get(aktif.id);
                  const keluar = (s?.tautanKeluar ?? []).map((id) => judulById.get(id)).filter(Boolean);
                  const masuk = (s?.tautanMasuk ?? []).map((id) => judulById.get(id)).filter(Boolean);
                  return (
                    <>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Menautkan ke ({keluar.length})
                        </p>
                        {keluar.length ? (
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {keluar.map((j) => (
                              <button
                                key={j}
                                type="button"
                                onClick={() => pilih(judulByKey.get(kunciJudul(j))?.id)}
                                className="chip bg-indigo-100 text-indigo-700"
                              >
                                {j}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-slate-500">Belum ada tautan keluar.</p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Disebut di ({masuk.length})
                        </p>
                        {masuk.length ? (
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {masuk.map((j) => (
                              <button
                                key={j}
                                type="button"
                                onClick={() => pilih(judulByKey.get(kunciJudul(j))?.id)}
                                className="chip bg-cyan-100 text-cyan-800"
                              >
                                {j}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-slate-500">Belum ada catatan lain yang menautkan ini.</p>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            </article>
          ) : (
            <p className="neu p-4 text-sm text-slate-500">
              Pilih catatan di kiri atau buat catatan baru untuk mulai brainstorming.
            </p>
          )}
        </div>

        {(notes.length > 0 || peta.belumAda.length > 0) && (
          <div className="min-w-0 lg:col-span-12">
            <section className="neu p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Peta catatan</h3>
                <span className="text-xs text-slate-500">
                  {notes.length} catatan · {peta.sisi.length} tautan
                </span>
              </div>
              {notes.length > 0 && <Peta peta={peta} aktifId={aktifId} onPilih={pilih} />}
              {peta.belumAda.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Tautan ke catatan yang belum ada ({peta.belumAda.length})
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {peta.belumAda.map((b) => (
                      <span key={b.judul} className="flex items-center gap-1.5">
                        <span className="chip bg-slate-200/80 text-slate-700">[[{b.judul}]]</span>
                        {editKey && (
                          <button
                            type="button"
                            onClick={() => buatDariJudul(b.judul)}
                            disabled={busy}
                            className="text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-50"
                          >
                            Buat
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
      {dialog}
    </GlassCard>
  );
}
