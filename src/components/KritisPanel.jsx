"use client";

import { useMemo, useState } from "react";
import { FiAlertTriangle, FiCheckCircle } from "react-icons/fi";
import { analisisKritis } from "@/lib/kritis.js";
import { copyText } from "@/lib/local.js";
import { toast } from "./umpan.jsx";
import { Badge, GlassCard, NeuButton, Notice, PanelTitle, PrimaryButton } from "./ui.jsx";

const TONE = { tinggi: "red", sedang: "amber", rendah: "slate" };

function teksPerbaikan(h) {
  const baris = [`Skor uji kritis: ${h.skor}/100 (${h.totalKata} kata)`];
  if (!h.temuan.length) {
    baris.push("Tidak ada temuan besar. Tetap cek bukti & logika argumen sebelum menyerahkan naskah.");
  }
  for (const t of h.temuan) {
    baris.push(`\n[${t.level}] ${t.judul} (${t.jumlah})`);
    baris.push(`Saran: ${t.saran}`);
    for (const c of t.contoh) baris.push(`- (${c.chapter}) ${c.teks}`);
  }
  return baris.join("\n");
}

export default function KritisPanel({ project, onKeTab }) {
  const [sibuk, setSibuk] = useState(false);

  const chapters = useMemo(() => {
    const daftar = [...new Set((project.outline ?? []).map((o) => o.chapter).filter((c) => c && c !== "umum"))];
    return daftar.length ? daftar.sort() : undefined;
  }, [project.outline]);

  const hasil = useMemo(
    () => analisisKritis({ naskah: project.naskah ?? [], quotes: project.quotes ?? [], chapters }),
    [project.naskah, project.quotes, chapters],
  );

  async function salin() {
    setSibuk(true);
    const ok = await copyText(teksPerbaikan(hasil));
    setSibuk(false);
    toast(ok ? "Daftar perbaikan tersalin." : "Gagal menyalin. Salin manual dari daftar.");
  }

  const toneSkor = hasil.skor >= 80 ? "green" : hasil.skor >= 60 ? "amber" : "red";
  const labelSkor = hasil.skor >= 80 ? "Kuat" : hasil.skor >= 60 ? "Perlu dirapikan" : "Banyak yang perlu diperbaiki";
  const jumlahBab = chapters?.length ?? 5;

  return (
    <GlassCard>
      <PanelTitle hint="Pemeriksaan heuristik tanpa LLM: klaim tanpa sitasi, klaim sebab-akibat tanpa bukti, kata lemah, paragraf panjang, bab kosong, dan sitasi yang belum cocok dengan daftar pustaka. Hasilnya saran, bukan penilaian mutlak.">
        Uji kritis naskah
      </PanelTitle>

      {hasil.totalKata === 0 ? (
        <div className="space-y-3">
          <Notice tone="info">
            Naskah masih kosong. Tulis minimal satu bab di tab Naskah, lalu kembali ke sini untuk memeriksa argumen.
          </Notice>
          <PrimaryButton onClick={() => onKeTab("naskah")}>Tulis naskah</PrimaryButton>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="neu flex flex-wrap items-center gap-4 p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Skor kritis</p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-bold tracking-tight text-slate-900">{hasil.skor}</span>
                <span className="text-sm text-slate-500">/ 100</span>
              </p>
              <Badge tone={toneSkor}>{labelSkor}</Badge>
            </div>
            <div className="min-w-0 flex-1 text-xs leading-relaxed text-slate-600">
              <p>
                {hasil.totalKata} kata diperiksa dari {jumlahBab} bab.
              </p>
              <p className="mt-1">
                {hasil.temuan.length
                  ? `${hasil.temuan.length} jenis temuan — lihat daftar di bawah.`
                  : "Tidak ada temuan besar. Argumen terlihat didukung sitasi."}
              </p>
            </div>
            <NeuButton onClick={salin} disabled={sibuk} className="shrink-0">
              Salin daftar perbaikan
            </NeuButton>
          </div>

          {hasil.temuan.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-emerald-700">
              <FiCheckCircle /> Naskah lolos pemeriksaan dasar.
            </p>
          ) : (
            <ul className="space-y-3">
              {hasil.temuan.map((t) => (
                <li key={t.kode} className="neu p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={TONE[t.level] ?? "slate"}>{t.level}</Badge>
                    <h3 className="text-sm font-semibold text-slate-900">{t.judul}</h3>
                    <span className="text-xs text-slate-500">{t.jumlah} kejadian</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{t.saran}</p>
                  {t.contoh.length > 0 && (
                    <ul className="mt-2 space-y-1.5">
                      {t.contoh.map((c, i) => (
                        <li key={i} className="rounded-lg bg-white/70 px-3 py-2 text-xs leading-relaxed text-slate-700">
                          <span className="font-semibold text-indigo-700">{c.chapter}:</span> {c.teks}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}

          <p className="text-xs leading-relaxed text-slate-500">
            <FiAlertTriangle className="mr-1 inline h-3.5 w-3.5" />
            Pemeriksaan ini memakai aturan bahasa sederhana; baca ulang kalimat yang ditandai dan diskusikan dengan pembimbing
            sebelum mengubah klaim penting.
          </p>
        </div>
      )}
    </GlassCard>
  );
}
