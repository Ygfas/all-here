"use client";

import { ringkasChecklist } from "@/lib/checklist.js";
import { progresOutline } from "@/lib/alur.js";
import { labelMilestone } from "@/lib/timeline.js";
import { GlassCard, PanelTitle } from "./ui.jsx";

export default function Pintasan({ project, onPilih, className = "" }) {
  const cek = ringkasChecklist(project.checklist);
  const alur = progresOutline(project.outline ?? []);
  const revisiTerbuka = project.revisions.filter((r) => !r.done).length;
  const nextMs = project.milestones.find((m) => !m.done) ?? null;
  const nextLabel = nextMs ? labelMilestone(nextMs.due_at, false, Date.now()) : null;
  const items = [
    { tab: "checklist", label: "Checklist", nilai: `${cek.selesai}/${cek.total}`, ket: "butir struktur" },
    { tab: "alur", label: "Alur", nilai: `${alur.selesai}/${alur.total}`, ket: "subbab selesai" },
    { tab: "bimbingan", label: "Bimbingan", nilai: `${revisiTerbuka}`, ket: "revisi terbuka" },
    {
      tab: "timeline",
      label: "Milestone",
      nilai: nextMs ? nextMs.title : "—",
      ket: nextLabel ? nextLabel.teks : "belum ada",
    },
    { tab: "berkas", label: "Berkas", nilai: `${project.documents.length}`, ket: "diunggah/dicatat" },
    { tab: "catatan", label: "Catatan", nilai: `${project.notes.length}`, ket: "saling terhubung" },
    { tab: "kutipan", label: "Kutipan", nilai: `${project.quotes.length}`, ket: "daftar pustaka" },
    { tab: "laporan", label: "Laporan", nilai: "Cetak", ket: "PDF bimbingan" },
  ];

  return (
    <GlassCard className={className}>
      <PanelTitle hint="Klik untuk membuka bagiannya.">Pintasan</PanelTitle>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
        {items.map((it) => (
          <button
            key={it.tab}
            type="button"
            onClick={() => onPilih(it.tab)}
            className="neu flex items-center justify-between gap-3 p-2.5 text-left"
          >
            <span className="min-w-0">
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">{it.label}</span>
              <span className="block truncate text-sm font-semibold text-slate-800" title={String(it.nilai)}>
                {it.nilai}
              </span>
            </span>
            <span className="max-w-[45%] shrink-0 truncate text-right text-xs text-slate-500" title={it.ket}>
              {it.ket}
            </span>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}
