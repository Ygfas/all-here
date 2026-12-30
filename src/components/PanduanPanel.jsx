"use client";

import { useState } from "react";
import { FiArrowRight, FiSearch } from "react-icons/fi";
import { GLOSARIUM, LANGKAH_PANDUAN, progresLangkah } from "@/lib/panduan.js";
import PilihUji from "./PilihUji.jsx";
import { Badge, GlassCard, Notice, PanelTitle, PrimaryButton } from "./ui.jsx";

export default function PanduanPanel({ project, adaDataset = false, petaTab = {}, onPilihTab }) {
  const [cari, setCari] = useState("");
  const q = cari.trim().toLowerCase();
  const glos = q
    ? GLOSARIUM.filter((g) => `${g.istilah} ${g.arti}`.toLowerCase().includes(q))
    : GLOSARIUM;
  const progres = progresLangkah(project, { adaDataset });

  return (
    <div className="space-y-4">
      <GlassCard>
        <PanelTitle hint="Alur yang sama dipakai untuk skripsi, laporan magang/PKL, penelitian pengembangan, dan makalah — semua jurusan. Klik tombol untuk langsung membuka bagiannya.">
          Panduan pemula
        </PanelTitle>
        {progres.semuaSelesai && (
          <div className="mb-3">
            <Notice tone="info">
              Semua langkah dasar sudah terlewati. Cek Uji kritis, Laporan, dan Latihan sidang sebelum sidang.
            </Notice>
          </div>
        )}
        <ol className="grid gap-3 lg:grid-cols-2">
          {LANGKAH_PANDUAN.map((l, i) => {
            const st = progres.langkah[i] ?? { selesai: false, aktif: false };
            return (
              <li key={l.judul} className={`neu p-4 ${st.aktif ? "ring-2 ring-indigo-400/70" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Langkah {i + 1}</p>
                  <Badge tone={st.selesai ? "green" : st.aktif ? "indigo" : "slate"}>
                    {st.selesai ? "Selesai" : st.aktif ? "Langkah aktif" : "Belum"}
                  </Badge>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-900">{l.judul}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{l.isi}</p>
                {st.aktif && (
                  <PrimaryButton
                    onClick={() => onPilihTab(l.tabs[0])}
                    className="mt-2 inline-flex items-center gap-1 !px-3 !py-1.5 text-xs"
                  >
                    Lanjutkan langkah ini <FiArrowRight className="h-3 w-3" />
                  </PrimaryButton>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {l.tabs.map((tid) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => onPilihTab(tid)}
                      className="neu-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      {petaTab[tid]?.label ?? tid} <FiArrowRight className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      </GlassCard>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <GlassCard className="h-full">
            <PanelTitle hint="Jawab pertanyaan singkat ini kalau bingung mau pakai uji yang mana. Aplikasi hanya memberi saran; tetap cek asumsi dan diskusikan dengan pembimbing.">
              Bingung pilih analisis?
            </PanelTitle>
            <PilihUji onPilih={() => onPilihTab("data")} teksAksi="Buka tab Data" />
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Setelah membuka tab Data, pilih uji yang direkomendasikan di daftar Uji (pembantu ini juga tersedia di sana).
            </p>
          </GlassCard>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <GlassCard className="h-full">
            <PanelTitle hint="Istilah yang sering muncul di bimbingan dan sidang.">Glosarium</PanelTitle>
            <label className="relative block">
              <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder="Cari istilah…"
                aria-label="Cari istilah glosarium"
                className="field w-full py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400"
              />
            </label>
            <div className="area-scroll mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
              {glos.map((g) => (
                <details key={g.istilah} className="neu p-3">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-800">{g.istilah}</summary>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{g.arti}</p>
                </details>
              ))}
              {!glos.length && (
                <p className="text-sm text-slate-500">Istilah “{cari}” belum ada di glosarium.</p>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {glos.length} dari {GLOSARIUM.length} istilah.
            </p>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
