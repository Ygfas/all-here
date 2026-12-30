"use client";

import { useEffect, useRef, useState } from "react";
import { FiCpu, FiDownload, FiSave, FiType, FiUpload } from "react-icons/fi";
import { CHAPTERS } from "@/lib/skripsi.js";
import { cekSitasiNaskah, formatNaskahMarkdown, hitungKata, naskahKeHtml, ringkasNaskah, sisipTeks, URUTAN_NASKAH } from "@/lib/naskah.js";
import { analisisKritis } from "@/lib/kritis.js";
import { sitasiDalamTeks, GAYA } from "@/lib/kutipan.js";
import { copyText } from "@/lib/local.js";
import { Badge, GlassCard, Notice, PanelTitle, PrimaryButton } from "./ui.jsx";

const AKSI = [
  ["parafrase", "Parafrase"],
  ["ringkas", "Ringkas"],
  ["cek-argumen", "Cek argumen lemah"],
  ["pertanyaan-sidang", "Buat pertanyaan sidang"],
];

function unduh(nama, isi, tipe) {
  const blob = isi instanceof Blob ? isi : new Blob([isi], { type: tipe });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function NaskahPanel({ projectId, project, editKey, onChanged, onKeTab }) {
  const [aktif, setAktif] = useState("bab1");
  const [drafts, setDrafts] = useState({});
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [imporBusy, setImporBusy] = useState(false);
  const [imporInfo, setImporInfo] = useState(null);
  const [docxBusy, setDocxBusy] = useState(false);
  const [aksi, setAksi] = useState("parafrase");
  const [teks, setTeks] = useState("");
  const [hasil, setHasil] = useState("");
  const [asistenBusy, setAsistenBusy] = useState(false);
  const [asistenErr, setAsistenErr] = useState("");
  const [sitasi, setSitasi] = useState(null);
  const [sitasiNote, setSitasiNote] = useState("");
  const [pilihSitasi, setPilihSitasi] = useState("");
  const [gayaNaskah, setGayaNaskah] = useState("apa");
  const taRef = useRef(null);

  useEffect(() => {
    const next = {};
    for (const ch of URUTAN_NASKAH) {
      const row = (project.naskah ?? []).find((n) => n.chapter === ch);
      next[ch] = { body: row?.body ?? "", target: row?.target ?? 0 };
    }
    setDrafts(next);
  }, [project]);

  const draft = drafts[aktif] ?? { body: "", target: 0 };
  const proyekGabungan = { ...project, naskah: URUTAN_NASKAH.map((ch) => ({ chapter: ch, ...(drafts[ch] ?? { body: "", target: 0 }) })) };
  const ringkas = ringkasNaskah(proyekGabungan);
  const infoAktif = ringkas.perBab.find((b) => b.chapter === aktif);
  const barisTersimpan = (project.naskah ?? []).find((n) => n.chapter === aktif);
  const kotor =
    (draft.body ?? "") !== (barisTersimpan?.body ?? "") ||
    Number(draft.target ?? 0) !== Number(barisTersimpan?.target ?? 0);
  const idxAktif = URUTAN_NASKAH.indexOf(aktif);
  const babBerikut = URUTAN_NASKAH[idxAktif + 1] ?? null;
  const adaKotor = URUTAN_NASKAH.some((ch) => {
    const d = drafts[ch];
    if (!d) return false;
    const row = (project.naskah ?? []).find((n) => n.chapter === ch);
    return (d.body ?? "") !== (row?.body ?? "") || Number(d.target ?? 0) !== Number(row?.target ?? 0);
  });

  useEffect(() => {
    if (!adaKotor) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [adaKotor]);

  async function simpan(lanjut = false) {
    setErr("");
    setNote("");
    setBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/naskah`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, chapter: aktif, body: draft.body ?? "", target: Number(draft.target) || 0 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal menyimpan naskah.");
        return;
      }
      setNote(`${CHAPTERS[aktif]} tersimpan (${hitungKata(draft.body)} kata).`);
      await onChanged();
      if (lanjut && babBerikut) {
        setAktif(babBerikut);
        setNote(`${CHAPTERS[aktif]} tersimpan — lanjut ${CHAPTERS[babBerikut]}.`);
      }
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  function unduhMd() {
    unduh(`${project.title || "naskah"}.md`, formatNaskahMarkdown(proyekGabungan, project.quotes ?? []), "text/markdown;charset=utf-8");
  }

  function unduhWord() {
    unduh(`${project.title || "naskah"}.doc`, naskahKeHtml(proyekGabungan, project.quotes ?? []), "application/msword");
  }

  async function unduhDocx() {
    setErr("");
    setDocxBusy(true);
    try {
      const { buatDocxNaskah } = await import("@/lib/docx.js");
      const blob = await buatDocxNaskah(proyekGabungan, project.quotes ?? []);
      unduh(`${project.title || "naskah"}.docx`, blob);
    } catch {
      setErr("Gagal membuat file .docx.");
    } finally {
      setDocxBusy(false);
    }
  }

  async function imporWord(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    setNote("");
    setImporInfo(null);
    if (!/\.docx$/i.test(file.name || "")) {
      setErr("Hanya file .docx yang didukung. Simpan dulu file .doc sebagai .docx di Word.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErr("File .docx maksimal 5 MB.");
      return;
    }
    setImporBusy(true);
    try {
      const form = new FormData();
      form.append("editKey", editKey);
      form.append("file", file);
      const res = await fetch(`/api/projects/${projectId}/docx`, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal membaca file .docx.");
        return;
      }
      const isiBaru = {};
      if (data.adaJudul && Array.isArray(data.bab) && data.bab.length) {
        for (const x of data.bab) {
          if (URUTAN_NASKAH.includes(x.chapter) && String(x.body ?? "").trim()) isiBaru[x.chapter] = x.body;
        }
      } else if (String(data.teks ?? "").trim()) {
        isiBaru[aktif] = data.teks;
      }
      const daftarBab = Object.keys(isiBaru);
      if (!daftarBab.length) {
        setErr("Tidak ada teks yang bisa diimpor dari file ini.");
        return;
      }
      const gagal = [];
      for (const ch of daftarBab) {
        const targetLama = Number((project.naskah ?? []).find((n) => n.chapter === ch)?.target ?? 0);
        const r = await fetch(`/api/projects/${projectId}/naskah`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ editKey, chapter: ch, body: isiBaru[ch], target: targetLama }),
        });
        if (!r.ok) {
          const d = await r.json().catch(() => ({}));
          gagal.push({ ch, pesan: `${CHAPTERS[ch] ?? ch}: ${d.error || "gagal disimpan"}` });
        }
      }
      await onChanged();
      if (gagal.length) setErr(`Sebagian bab gagal disimpan — ${gagal.map((g) => g.pesan).join("; ")}`);
      const babTersimpan = daftarBab.filter((ch) => !gagal.some((g) => g.ch === ch));
      if (babTersimpan.length) {
        setAktif(babTersimpan[0]);
        const chapters = [...new Set((project.outline ?? []).map((o) => o.chapter).filter((c) => c && c !== "umum"))];
        const naskahGabungan = URUTAN_NASKAH.map((ch) => ({
          chapter: ch,
          body: isiBaru[ch] ?? (project.naskah ?? []).find((n) => n.chapter === ch)?.body ?? "",
        }));
        const kritis = analisisKritis({
          naskah: naskahGabungan,
          quotes: project.quotes ?? [],
          chapters: chapters.length ? chapters : undefined,
        });
        setImporInfo({ bab: babTersimpan, skor: kritis.skor, temuan: kritis.temuan.length });
        setNote(`Word diimpor dan tersimpan ke ${babTersimpan.map((ch) => CHAPTERS[ch] ?? ch).join(", ")}.`);
      }
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setImporBusy(false);
    }
  }

  function cekSitasi() {
    setSitasiNote("");
    setSitasi(cekSitasiNaskah(proyekGabungan));
  }

  function sisipkan() {
    const q = (project.quotes ?? []).find((x) => x.id === pilihSitasi);
    if (!q) {
      setSitasiNote("Pilih kutipan dulu untuk disisipkan.");
      return;
    }
    const sisipan = sitasiDalamTeks(project.quotes ?? [], q, gayaNaskah);
    const el = taRef.current;
    const pos = el && typeof el.selectionStart === "number" ? el.selectionStart : (draft.body ?? "").length;
    const bodyBaru = sisipTeks(draft.body ?? "", sisipan, pos);
    setDrafts((d) => ({ ...d, [aktif]: { ...(d[aktif] ?? { target: 0 }), body: bodyBaru } }));
    setSitasiNote(`Sitasi ${sisipan} disisipkan — jangan lupa simpan bab.`);
    setTimeout(() => setSitasiNote(""), 3000);
  }

  async function jalankanAsisten() {
    setAsistenErr("");
    setHasil("");
    if (teks.trim().length < 3) {
      setAsistenErr("Tempel teks dulu (minimal 3 karakter).");
      return;
    }
    setAsistenBusy(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/asisten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, aksi, teks }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAsistenErr(data.error || "Asisten gagal menjawab.");
        return;
      }
      setHasil(data.hasil ?? "");
    } catch {
      setAsistenErr("Tidak bisa menghubungi server.");
    } finally {
      setAsistenBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <GlassCard>
        <PanelTitle hint="Tulis draf per bab, pasang target kata, dan unduh naskah gabungan sebagai .md atau .doc (Word).">
          <span className="inline-flex items-center gap-2">
            <FiType className="h-4 w-4 text-indigo-600" /> Naskah
          </span>
        </PanelTitle>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih bab naskah">
          {URUTAN_NASKAH.map((ch) => {
            const b = ringkas.perBab.find((x) => x.chapter === ch);
            return (
              <button
                key={ch}
                type="button"
                onClick={() => setAktif(ch)}
                aria-current={aktif === ch ? "true" : undefined}
                className={`${aktif === ch ? "btn-primary" : "neu-btn"} px-3 py-1.5 text-xs font-semibold`}
              >
                {CHAPTERS[ch]}
                {b?.kata ? ` · ${b.kata}` : ""}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <Badge tone={infoAktif?.target ? (infoAktif.persen >= 100 ? "green" : "amber") : "slate"}>
            {hitungKata(draft.body)} kata
            {infoAktif?.target ? ` / target ${infoAktif.target} (${infoAktif.persen}%)` : " (target belum diisi)"}
          </Badge>
          <span>
            Total naskah: {ringkas.totalKata} kata
            {ringkas.totalTarget ? ` · target ${ringkas.totalTarget}` : ""}
          </span>
          {editKey && (
            <Badge tone={kotor ? "amber" : "green"}>{kotor ? "Belum disimpan" : "Tersimpan"}</Badge>
          )}
        </div>
        {infoAktif?.target > 0 && (
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200/70">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500"
              style={{ width: `${Math.max(2, infoAktif.persen)}%` }}
            />
          </div>
        )}

        {editKey ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label
                className={`neu-btn inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-700 ${
                  imporBusy ? "opacity-60" : ""
                }`}
              >
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={imporWord}
                  disabled={imporBusy}
                  aria-label="Impor file Word .docx"
                  className="sr-only"
                />
                <FiUpload className="h-3.5 w-3.5" /> {imporBusy ? "Membaca Word…" : "Impor Word (.docx)"}
              </label>
              <span className="text-xs leading-relaxed text-slate-500">
                Bab I–V (angka/romawi) dipetakan otomatis; teks sebelum BAB I masuk ke tab Umum.
              </span>
            </div>
            {imporInfo && (
              <div className="mt-3">
                <Notice tone="info">
                  Word diimpor ke {imporInfo.bab.map((ch) => CHAPTERS[ch] ?? ch).join(", ")}. Skor kritis awal:{" "}
                  {imporInfo.skor}/100
                  {imporInfo.temuan ? ` · ${imporInfo.temuan} jenis temuan.` : " · tidak ada temuan besar."}
                  {onKeTab && (
                    <button
                      type="button"
                      onClick={() => onKeTab("kritis")}
                      className="ml-2 font-semibold text-indigo-700 underline"
                    >
                      Buka Uji kritis
                    </button>
                  )}
                </Notice>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-slate-700">Target kata {CHAPTERS[aktif]}</span>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={draft.target}
                  onChange={(e) =>
                    setDrafts((d) => ({ ...d, [aktif]: { ...(d[aktif] ?? { body: "", target: 0 }), target: e.target.value } }))
                  }
                  aria-label="Target kata"
                  className="field w-32 px-3 py-1.5 text-sm text-slate-800"
                />
              </label>
            </div>
            {(project.quotes ?? []).length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  value={pilihSitasi}
                  onChange={(e) => setPilihSitasi(e.target.value)}
                  aria-label="Pilih kutipan untuk disisipkan"
                  className="field min-w-0 max-w-xs px-2 py-1.5 text-sm text-slate-800"
                >
                  <option value="">Sisipkan sitasi dari daftar pustaka…</option>
                  {(project.quotes ?? []).map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.author} ({q.year}) — {q.title}
                    </option>
                  ))}
                </select>
                <select
                  value={gayaNaskah}
                  onChange={(e) => setGayaNaskah(e.target.value)}
                  aria-label="Gaya sitasi naskah"
                  className="field px-2 py-1.5 text-sm text-slate-800"
                >
                  {Object.entries(GAYA).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={sisipkan} className="neu-btn px-3 py-1.5 text-sm font-semibold text-slate-700">
                  Sisipkan sitasi
                </button>
                <button type="button" onClick={cekSitasi} className="neu-btn px-3 py-1.5 text-sm font-semibold text-slate-700">
                  Cek sitasi naskah
                </button>
              </div>
            )}
            {sitasiNote && <p className="mt-1 text-xs text-slate-600">{sitasiNote}</p>}
            <textarea
              ref={taRef}
              value={draft.body}
              onChange={(e) =>
                setDrafts((d) => ({ ...d, [aktif]: { ...(d[aktif] ?? { body: "", target: 0 }), body: e.target.value } }))
              }
              rows={12}
              placeholder={`Tulis draf ${CHAPTERS[aktif]} di sini…`}
              aria-label={`Draf naskah ${CHAPTERS[aktif]}`}
              className="field mt-2 w-full resize-y px-3 py-2 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <PrimaryButton onClick={() => simpan(false)} disabled={busy}>
                <FiSave className="mr-1 inline h-4 w-4" /> {busy ? "Menyimpan…" : "Simpan bab"}
              </PrimaryButton>
              {babBerikut && (
                <button
                  type="button"
                  onClick={() => simpan(true)}
                  disabled={busy}
                  className="neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Simpan &amp; lanjut {CHAPTERS[babBerikut]}
                </button>
              )}
              <button
                type="button"
                onClick={() => setTeks(draft.body ?? "")}
                className="neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700"
              >
                Kirim bab ini ke asisten
              </button>
            </div>
          </>
        ) : (
          <p className="mt-3 whitespace-pre-wrap rounded-xl bg-white/60 p-3 text-sm leading-relaxed text-slate-800">
            {draft.body || "Belum ada draf untuk bab ini."}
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
        {sitasi && (
          <div className="mt-3 space-y-2 text-sm">
            <Notice tone="info">
              {sitasi.jumlahSitasi} sitasi dikenali di naskah · {sitasi.tanpaEntri.length} belum ada di daftar pustaka ·{" "}
              {sitasi.takDikutip.length} ada di daftar pustaka tetapi belum dikutip.
            </Notice>
            {sitasi.tanpaEntri.length > 0 && (
              <ul className="space-y-1 text-xs text-slate-700">
                {sitasi.tanpaEntri.map((x) => (
                  <li key={`${x.author}-${x.year}`} className="neu p-2">
                    {x.author} ({x.year}) · {x.jumlah}× · {x.sumber.map((s) => s.title).join(", ")}
                  </li>
                ))}
              </ul>
            )}
            {sitasi.takDikutip.length > 0 && (
              <ul className="space-y-1 text-xs text-slate-700">
                {sitasi.takDikutip.map((x) => (
                  <li key={`${x.author}-${x.year}`} className="neu p-2">
                    {x.author} ({x.year}). {x.title}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={unduhMd} className="neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700">
            <FiDownload className="mr-1 inline h-3.5 w-3.5" /> Unduh .md
          </button>
          <button
            type="button"
            onClick={unduhWord}
            className="neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700"
          >
            <FiDownload className="mr-1 inline h-3.5 w-3.5" /> Unduh .doc
          </button>
          <button
            type="button"
            onClick={unduhDocx}
            disabled={docxBusy}
            className="neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
          >
            <FiDownload className="mr-1 inline h-3.5 w-3.5" /> {docxBusy ? "Menyiapkan…" : "Unduh .docx (Word)"}
          </button>
        </div>
      </GlassCard>

      <GlassCard>
        <PanelTitle hint="Opsional — butuh LLM_API_KEY di .env server. Hasil selalu dicek ulang; jangan tempel mentah ke skripsi.">
          <span className="inline-flex items-center gap-2">
            <FiCpu className="h-4 w-4 text-indigo-600" /> Asisten LLM
          </span>
        </PanelTitle>
        {editKey ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={aksi}
                onChange={(e) => setAksi(e.target.value)}
                aria-label="Aksi asisten"
                className="field px-3 py-1.5 text-sm text-slate-800"
              >
                {AKSI.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={jalankanAsisten}
                disabled={asistenBusy}
                className="btn-primary px-4 py-2 text-sm font-semibold disabled:opacity-60"
              >
                {asistenBusy ? "Memproses…" : "Jalankan"}
              </button>
            </div>
            <textarea
              value={teks}
              onChange={(e) => setTeks(e.target.value)}
              rows={4}
              maxLength={8000}
              placeholder="Tempel paragraf yang mau diparafrase/diringkas/diperiksa, atau klik 'Kirim bab ini ke asisten'."
              aria-label="Teks asisten"
              className="field mt-2 w-full resize-y px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400"
            />
            {asistenErr && (
              <div className="mt-2">
                <Notice>{asistenErr}</Notice>
              </div>
            )}
            {hasil && (
              <div className="mt-2">
                <textarea
                  readOnly
                  value={hasil}
                  rows={6}
                  aria-label="Hasil asisten"
                  className="field w-full resize-y px-3 py-2 text-sm leading-relaxed text-slate-800"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyText(hasil);
                    setAsistenErr(ok ? "" : "Gagal menyalin hasil.");
                    if (ok) setAsistenErr("Hasil asisten tersalin.");
                    setTimeout(() => setAsistenErr(""), 2000);
                  }}
                  className="neu-btn mt-2 px-3.5 py-2 text-sm font-semibold text-slate-700"
                >
                  Salin hasil
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-600">Asisten hanya untuk pemilik atau kolaborator.</p>
        )}
      </GlassCard>
    </div>
  );
}
