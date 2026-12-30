"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Modal konfirmasi di dalam aplikasi, pengganti window.confirm. */
export function useKonfirmasi() {
  const [minta, setMinta] = useState(null);
  const konfirmasi = useCallback(
    (pesan, { judul = "Konfirmasi", label = "Lanjutkan" } = {}) =>
      new Promise((resolve) => setMinta({ pesan, judul, label, resolve })),
    [],
  );

  useEffect(() => {
    if (!minta) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        minta.resolve(false);
        setMinta(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [minta]);

  const jawab = (hasil) => {
    minta.resolve(hasil);
    setMinta(null);
  };

  const dialog =
    minta && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
            onClick={() => jawab(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="judul-konfirmasi"
              className="glass w-full max-w-md p-5 sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="judul-konfirmasi" className="text-base font-bold tracking-tight text-slate-900">
                {minta.judul}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{minta.pesan}</p>
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => jawab(false)}
                  className="neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button type="button" onClick={() => jawab(true)} className="btn-primary px-4 py-2 text-sm font-semibold">
                  {minta.label}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return { konfirmasi, dialog };
}

let daftar = [];
const dengar = new Set();
const sebar = () => dengar.forEach((f) => f());

export function tutupToast(id) {
  daftar = daftar.filter((t) => t.id !== id);
  sebar();
}

/** Notifikasi singkat dengan aksi opsional (mis. "Urungkan"). */
export function toast(pesan, { aksi, onAksi, durasi = 7000 } = {}) {
  const id = Math.random().toString(36).slice(2);
  daftar = [...daftar, { id, pesan, aksi, onAksi }];
  sebar();
  if (durasi > 0) setTimeout(() => tutupToast(id), durasi);
  return id;
}

export function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const f = () => setItems(daftar);
    dengar.add(f);
    f();
    return () => dengar.delete(f);
  }, []);

  if (!items.length) return null;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className="glass pointer-events-auto flex max-w-xl flex-wrap items-center gap-3 px-4 py-3 text-sm text-slate-800 shadow-lg"
        >
          <span>{t.pesan}</span>
          {t.aksi && (
            <button
              type="button"
              onClick={() => {
                tutupToast(t.id);
                t.onAksi?.();
              }}
              className="font-semibold text-indigo-700 hover:underline"
            >
              {t.aksi}
            </button>
          )}
          <button
            type="button"
            onClick={() => tutupToast(t.id)}
            aria-label="Tutup notifikasi"
            className="ml-auto text-slate-400 hover:text-slate-700"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
