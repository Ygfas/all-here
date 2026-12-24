"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSemuaAkses } from "@/lib/local.js";
import { skorKesiapan } from "@/lib/siap.js";
import { labelMilestone } from "@/lib/timeline.js";
import { labelPeran, ringkasKomentar } from "@/lib/kolab.js";
import { Badge } from "@/components/ui.jsx";

export default function RuangPembimbing() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    let batal = false;
    (async () => {
      const akses = getSemuaAkses();
      const out = [];
      for (const [id, token] of Object.entries(akses)) {
        try {
          const infoRes = await fetch(`/api/shares/${token}`);
          if (!infoRes.ok) continue;
          const info = await infoRes.json();
          if (info.revoked || info.expired || info.projectId !== id) continue;
          const pRes = await fetch(`/api/projects/${id}`);
          if (!pRes.ok) continue;
          const p = await pRes.json();
          out.push({
            id,
            title: p.title,
            role: info.role,
            label: info.label,
            skor: skorKesiapan(p).skor,
            komentar: ringkasKomentar(p.comments).terbuka,
            revisi: p.revisions.filter((r) => !r.done).length,
            revisiBelumVerif: p.revisions.filter((r) => r.done && !r.verified).length,
            next: p.milestones.find((m) => !m.done) ?? null,
          });
        } catch {
          // abaikan proyek yang gagal dimuat
        }
      }
      if (!batal) setItems(out);
    })();
    return () => {
      batal = true;
    };
  }, []);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <Link href="/" className="text-xs font-semibold text-slate-500 hover:text-slate-800">
        ← All Three
      </Link>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Ruang Pembimbing</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        Proyek yang pernah kamu buka lewat link pembimbing atau kolaborator di perangkat ini. Token akses tersimpan
        hanya di browser ini; proyek yang linknya dicabut atau kedaluwarsa tidak muncul lagi.
      </p>

      {!items ? (
        <p className="mt-6 text-sm text-slate-500">Memuat…</p>
      ) : items.length === 0 ? (
        <p className="neu mt-6 p-4 text-sm text-slate-500">
          Belum ada proyek. Buka link akses yang dibagikan mahasiswa dulu, nanti proyeknya muncul di sini.
        </p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {items.map((it) => (
            <li key={it.id} className="neu flex flex-col gap-2 p-4">
              <Link href={`/p/${it.id}`} className="break-words text-sm font-semibold text-slate-900 hover:text-indigo-700">
                {it.title}
              </Link>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone={it.role === "dosen" ? "cyan" : "amber"}>
                  {labelPeran(it.role)}
                  {it.label ? ` · ${it.label}` : ""}
                </Badge>
                <Badge tone={it.skor >= 80 ? "green" : it.skor >= 50 ? "amber" : "red"}>Kesiapan {it.skor}%</Badge>
                <Badge tone={it.komentar ? "amber" : "slate"}>{it.komentar} komentar terbuka</Badge>
                <Badge tone={it.revisi ? "amber" : "slate"}>{it.revisi} revisi terbuka</Badge>
                {it.revisiBelumVerif > 0 && <Badge tone="cyan">{it.revisiBelumVerif} revisi siap diverifikasi</Badge>}
                {it.next && (
                  <Badge tone="cyan">
                    {it.next.title}: {labelMilestone(it.next.due_at, false, Date.now()).teks}
                  </Badge>
                )}
              </div>
              <Link href={`/p/${it.id}`} className="text-xs font-semibold text-indigo-600 hover:underline">
                Buka proyek →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
