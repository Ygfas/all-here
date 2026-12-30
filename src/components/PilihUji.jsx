"use client";

import { useState } from "react";
import { TUJUAN_UJI, labelUji, rekomendasiUji } from "@/lib/panduan.js";
import { NeuButton } from "./ui.jsx";

const selectCls = "field w-full px-3 py-2 text-sm text-slate-800";

/** Pembantu memilih uji statistik untuk pemula; onPilih(id) dipanggil saat pengguna menerapkan uji. */
export default function PilihUji({ onPilih, teksAksi = "Pakai uji ini" }) {
  const [tujuan, setTujuan] = useState("");
  const [pasangan, setPasangan] = useState(false);
  const [normal, setNormal] = useState("belum");
  const [homogen, setHomogen] = useState("belum");

  const r = rekomendasiUji({ tujuan, pasangan, normal, homogen });
  const perluNormal = ["banding2", "banding3", "hubungan", "pengaruh"].includes(tujuan);
  const perluHomogen = ["banding2", "banding3"].includes(tujuan) && !(tujuan === "banding2" && pasangan);

  return (
    <div className="space-y-2">
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-slate-700">Tujuan analisis</span>
        <select
          value={tujuan}
          onChange={(e) => setTujuan(e.target.value)}
          className={selectCls}
          aria-label="Tujuan analisis"
        >
          <option value="">— pilih tujuan —</option>
          {TUJUAN_UJI.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      {tujuan === "banding2" && (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={pasangan}
            onChange={(e) => setPasangan(e.target.checked)}
            className="accent-indigo-600"
          />
          Data berpasangan (objek sama diukur dua kali)
        </label>
      )}

      {perluNormal && (
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Data sudah normal? (Shapiro-Wilk)</span>
          <select value={normal} onChange={(e) => setNormal(e.target.value)} className={selectCls}>
            <option value="belum">Belum dicek</option>
            <option value="ya">Ya, normal</option>
            <option value="tidak">Tidak normal</option>
          </select>
        </label>
      )}

      {perluHomogen && (
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Varians sudah homogen? (Levene)</span>
          <select value={homogen} onChange={(e) => setHomogen(e.target.value)} className={selectCls}>
            <option value="belum">Belum dicek</option>
            <option value="ya">Ya, homogen</option>
            <option value="tidak">Tidak homogen</option>
          </select>
        </label>
      )}

      <div className="neu p-3 text-sm text-slate-700" role="status">
        {r.id ? (
          <>
            <p className="font-semibold text-slate-900">Rekomendasi: {r.label}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{r.alasan}</p>
            {r.cekAsumsi.length > 0 && (
              <p className="mt-1 text-xs text-slate-600">Cek dulu: {r.cekAsumsi.map((id) => labelUji(id)).join(", ")}.</p>
            )}
            {r.alternatif && (
              <p className="mt-1 text-xs text-slate-600">Alternatif: {labelUji(r.alternatif)}.</p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              <NeuButton onClick={() => onPilih(r.id)} className="!px-3 !py-1.5 text-xs">
                {teksAksi}
              </NeuButton>
              {r.cekAsumsi.length > 0 && r.cekAsumsi[0] !== r.id && (
                <NeuButton onClick={() => onPilih(r.cekAsumsi[0])} className="!px-3 !py-1.5 text-xs">
                  Cek asumsi: {labelUji(r.cekAsumsi[0])}
                </NeuButton>
              )}
            </div>
          </>
        ) : (
          <p className="text-xs leading-relaxed text-slate-600">{r.alasan}</p>
        )}
      </div>
    </div>
  );
}
