"use client";

import { CHAPTERS, KINDS, STATUSES } from "@/lib/skripsi.js";
import { dataLaporan } from "@/lib/laporan.js";
import { labelMilestone } from "@/lib/timeline.js";
import { formatDaftarPustaka } from "@/lib/kutipan.js";
import { Badge, GlassCard, NeuButton, PanelTitle } from "./ui.jsx";

const TONE_PROGRES = { final: "green", revisi: "amber", draf: "cyan" };

export default function LaporanPanel({ project }) {
  const now = Date.now();
  const d = dataLaporan(project, now);
  const quotes = project.quotes ?? [];

  return (
    <GlassCard>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PanelTitle hint={`Dicetak dari data proyek per ${d.tanggal}. Tombol cetak memakai dialog cetak browser — pilih "Simpan sebagai PDF".`}>
          Laporan bimbingan
        </PanelTitle>
        <NeuButton className="no-print" onClick={() => window.print()}>
          Cetak / simpan PDF
        </NeuButton>
      </div>

      <article className="space-y-5">
        <header>
          <h2 className="text-xl font-bold text-slate-900">{d.judul}</h2>
          <p className="mt-1 text-xs text-slate-500">Laporan bimbingan · {d.tanggal}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            <span className="font-semibold text-slate-900">Langkah berikutnya: </span>
            {d.langkah}
          </p>
        </header>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Kesiapan sidang</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={d.siap.skor >= 80 ? "green" : d.siap.skor >= 50 ? "amber" : "red"}>
              {d.siap.skor}% · {d.siap.label}
            </Badge>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-slate-800">
            {d.siap.rincian.map((r) => (
              <li key={r.label}>
                • {r.label}: {r.poin}/{r.maks}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Progres bab</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {d.bab.map((b) => (
              <Badge key={b.kind} tone={TONE_PROGRES[b.status] ?? "slate"}>
                {b.label}: {b.status ? STATUSES[b.status] : "belum ada"}
              </Badge>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {d.checklist.perBab.map((b) => (
              <Badge key={b.kind} tone={b.selesai === b.total ? "green" : "slate"}>
                Checklist {CHAPTERS[b.kind]}: {b.selesai}/{b.total}
              </Badge>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {d.berkas.length} berkas · {d.revisiTerbuka.length} revisi terbuka · {d.revisiSelesai.length} revisi selesai ·{" "}
            {d.tenggat.length} tenggat aktif · {d.jumlahKutipan} kutipan · {d.jumlahCatatan} catatan
          </p>
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Milestone</h3>
          {d.milestones.length ? (
            <ul className="mt-2 space-y-1.5">
              {d.milestones.map((m) => {
                const lab = labelMilestone(m.due_at, m.done, now);
                return (
                  <li key={m.id} className="flex flex-wrap items-center gap-2 text-sm text-slate-800">
                    <span>{m.title}</span>
                    <Badge tone={lab.tone}>{lab.teks}</Badge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Belum ada milestone.</p>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Catatan bimbingan</h3>
          {d.revisiTerbuka.length === 0 && d.revisiSelesai.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Belum ada catatan bimbingan.</p>
          ) : (
            <div className="mt-2 space-y-2 text-sm text-slate-800">
              {d.revisiTerbuka.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-700">Masih dikerjakan ({d.revisiTerbuka.length})</p>
                  <ul className="mt-1 space-y-1">
                    {d.revisiTerbuka.map((r) => (
                      <li key={r.id}>
                        • {CHAPTERS[r.chapter] ?? CHAPTERS.umum}: {r.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {d.revisiSelesai.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-700">Sudah selesai ({d.revisiSelesai.length})</p>
                  <ul className="mt-1 space-y-1">
                    {d.revisiSelesai.map((r) => (
                      <li key={r.id} className="text-slate-500">
                        • {CHAPTERS[r.chapter] ?? CHAPTERS.umum}: {r.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tenggat aktif</h3>
          {d.tenggat.length ? (
            <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
              {d.tenggat.map((t) => {
                const lab = labelMilestone(t.due_at, false, now);
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-2">
                    <span>{t.title}</span>
                    <Badge tone={lab.tone}>{lab.teks}</Badge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Tidak ada tenggat aktif.</p>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Berkas</h3>
          {d.berkas.length ? (
            <ul className="mt-2 space-y-1 text-sm text-slate-800">
              {d.berkas.map((b) => (
                <li key={b.id}>
                  • {b.title} — {KINDS[b.kind] ?? b.kind} · {STATUSES[b.status] ?? b.status}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Belum ada berkas.</p>
          )}
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Daftar pustaka sementara ({d.jumlahKutipan})
          </h3>
          {quotes.length ? (
            <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800">
              {formatDaftarPustaka(quotes)}
            </pre>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Belum ada kutipan.</p>
          )}
        </section>
      </article>
    </GlassCard>
  );
}
