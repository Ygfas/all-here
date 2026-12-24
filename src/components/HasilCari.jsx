"use client";

import { GlassCard, PanelTitle } from "./ui.jsx";

export default function HasilCari({ query, hasil, onPilih }) {
  return (
    <GlassCard>
      <PanelTitle hint={`${hasil.length} hasil untuk "${query}". Klik untuk membuka bagiannya.`}>Cari</PanelTitle>
      <ul className="space-y-2">
        {hasil.map((h, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => onPilih(h.tab)}
              className="neu flex w-full items-start justify-between gap-3 p-3 text-left"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-800">{h.teks}</span>
                <span className="mt-0.5 block text-xs text-slate-500">
                  {h.jenis} · {h.ket}
                </span>
              </span>
              <span className="shrink-0 text-xs font-semibold text-indigo-600">Buka</span>
            </button>
          </li>
        ))}
        {!hasil.length && <li className="text-sm text-slate-500">Tidak ada yang cocok.</li>}
      </ul>
    </GlassCard>
  );
}
