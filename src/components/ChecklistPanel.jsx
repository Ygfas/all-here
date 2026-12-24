"use client";

import { useState } from "react";
import { CHECKLIST } from "@/lib/checklist.js";
import { CHAPTERS } from "@/lib/skripsi.js";
import { Badge, GlassCard, Notice, PanelTitle } from "./ui.jsx";

export default function ChecklistPanel({ projectId, checklist, editKey, onChanged }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const map = new Map((checklist ?? []).map((c) => [`${c.kind}:${c.idx}`, c.done]));

  async function ubah(kind, idx, done) {
    setErr("");
    setBusy(`${kind}:${idx}`);
    try {
      const res = await fetch(`/api/projects/${projectId}/checklist`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, kind, idx, done: !done }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Gagal mengubah checklist.");
        return;
      }
      await onChanged();
    } catch {
      setErr("Tidak bisa menghubungi server.");
    } finally {
      setBusy("");
    }
  }

  return (
    <GlassCard>
      <PanelTitle hint="Butir standar struktur skripsi per bab. Centang yang sudah ada isinya di berkasmu.">
        Checklist
      </PanelTitle>
      {err && (
        <div className="mb-3">
          <Notice>{err}</Notice>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(CHECKLIST).map(([kind, items]) => {
          const selesai = items.filter((_, i) => map.get(`${kind}:${i}`)).length;
          return (
            <section key={kind} className="neu p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{CHAPTERS[kind]}</h3>
                <Badge tone={selesai === items.length ? "green" : "slate"}>
                  {selesai}/{items.length}
                </Badge>
              </div>
              <ul className="mt-2 space-y-1.5">
                {items.map((label, idx) => {
                  const done = Boolean(map.get(`${kind}:${idx}`));
                  return (
                    <li key={idx} className="flex items-start gap-2.5">
                      {editKey ? (
                        <input
                          type="checkbox"
                          checked={done}
                          disabled={busy === `${kind}:${idx}`}
                          onChange={() => ubah(kind, idx, done)}
                          aria-label={`${label} (${CHAPTERS[kind]})`}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600"
                        />
                      ) : (
                        <span
                          className={`mt-1 h-2 w-2 shrink-0 rounded-full ${done ? "bg-emerald-500" : "bg-slate-300"}`}
                        />
                      )}
                      <span className={`text-sm ${done ? "text-slate-400 line-through" : "text-slate-800"}`}>
                        {label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </GlassCard>
  );
}
