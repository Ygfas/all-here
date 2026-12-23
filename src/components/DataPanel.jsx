"use client";

import { useState } from "react";
import { parseCsv } from "@/lib/csv.js";
import { runSpec } from "@/lib/run.js";
import { saveDataset } from "@/lib/local.js";
import HasilUji from "./HasilUji.jsx";
import { GlassCard, Notice, NeuButton, PanelTitle, PrimaryButton } from "./ui.jsx";

const TESTS = [
  { id: "deskriptif", label: "Deskriptif (ringkasan)" },
  { id: "pearson", label: "Korelasi Pearson" },
  { id: "regresi", label: "Regresi linear" },
  { id: "uji-t", label: "Uji t independen" },
  { id: "chi-square", label: "Chi-square" },
];

const selectCls = "field w-full px-3 py-2 text-sm text-slate-800";

export default function DataPanel({ projectId, dataset, setDataset }) {
  const [uji, setUji] = useState("deskriptif");
  const [x, setX] = useState("");
  const [y, setY] = useState("");
  const [group, setGroup] = useState("");
  const [hasil, setHasil] = useState(null);
  const [err, setErr] = useState("");
  const [catatan, setCatatan] = useState("");
  const [busy, setBusy] = useState(false);

  const numCols = dataset ? dataset.columns.filter((c) => c.type === "number").map((c) => c.name) : [];
  const catCols = dataset ? dataset.columns.filter((c) => c.type === "string").map((c) => c.name) : [];

  const numX = numCols.includes(x) ? x : numCols[0] ?? "";
  const numY = numCols.includes(y) && y !== numX ? y : numCols.find((c) => c !== numX) ?? "";
  const catA = catCols.includes(x) ? x : catCols[0] ?? "";
  const catB = catCols.includes(y) && y !== catA ? y : catCols.find((c) => c !== catA) ?? "";
  const grp = catCols.includes(group) ? group : catCols[0] ?? "";

  async function unggahCsv(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setHasil(null);
    setCatatan("");
    try {
      const ds = parseCsv(await file.text());
      ds.name = file.name.replace(/\.[^.]+$/, "");
      setDataset(ds);
      const ok = saveDataset(projectId, ds);
      if (!ok) setCatatan("CSV ini di atas 1,5 MB, jadi hanya disimpan di memori. Akan hilang saat halaman ditutup.");
    } catch (ex) {
      setErr(ex.message || "CSV tidak bisa dibaca.");
    }
    e.target.value = "";
  }

  function gantiUji(v) {
    setUji(v);
    setX("");
    setY("");
    setGroup("");
    setHasil(null);
    setErr("");
  }

  function hitung() {
    setErr("");
    let spec;
    if (uji === "deskriptif") spec = { test: "deskriptif" };
    else if (uji === "pearson" || uji === "regresi") {
      if (!numX || !numY || numX === numY) return setErr("Butuh dua kolom angka yang berbeda.");
      spec = { test: uji, x: numX, y: numY };
    } else if (uji === "uji-t") {
      if (!grp || !numX) return setErr("Butuh satu kolom kategori dan satu kolom angka.");
      spec = { test: "uji-t", group: grp, value: numX };
    } else {
      if (!catA || !catB) return setErr("Butuh dua kolom kategori yang berbeda.");
      spec = { test: "chi-square", a: catA, b: catB };
    }
    try {
      setHasil(runSpec(spec, dataset.rows, dataset.columns));
    } catch (ex) {
      setHasil(null);
      setErr(ex.message || "Uji gagal dihitung.");
    }
  }

  const previewHead = dataset ? dataset.columns.slice(0, 6).map((c) => c.name) : [];
  const previewRows = dataset
    ? dataset.rows.slice(0, 5).map((r) => previewHead.map((h) => String(r[h] ?? "")))
    : [];

  return (
    <GlassCard>
      <PanelTitle hint="Unggah CSV, pilih uji, dapat tabel dan paragraf interpretasi. Perhitungan jalan di browser ini;">
        Data
      </PanelTitle>

      <label className="neu-btn inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-sm font-semibold text-slate-700">
        <input type="file" accept=".csv,text/csv" onChange={unggahCsv} className="sr-only" />
        {dataset ? "Ganti CSV" : "Pilih file CSV"}
      </label>

      {catatan && (
        <div className="mt-3">
          <Notice tone="info">{catatan}</Notice>
        </div>
      )}

      {dataset && (
        <>
          <p className="mt-3 text-sm text-slate-600">
            <span className="font-semibold text-slate-800">{dataset.name || "dataset.csv"}</span> · {dataset.rows.length} baris ·{" "}
            {dataset.columns.length} kolom
          </p>

          <div className="neu-inset mt-3 overflow-x-auto p-3">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-500">
                  {previewHead.map((h) => (
                    <th key={h} className="py-1 pr-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((r, i) => (
                  <tr key={i} className="border-t border-slate-200/70">
                    {r.map((c, j) => (
                      <td key={j} className="py-1 pr-3 text-slate-800">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 space-y-3">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Uji</span>
              <select value={uji} onChange={(e) => gantiUji(e.target.value)} className={selectCls}>
                {TESTS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            {(uji === "pearson" || uji === "regresi") && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-slate-700">
                    {uji === "regresi" ? "X (prediktor)" : "Kolom X"}
                  </span>
                  <select value={numX} onChange={(e) => setX(e.target.value)} className={selectCls}>
                    {numCols.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-slate-700">
                    {uji === "regresi" ? "Y (respons)" : "Kolom Y"}
                  </span>
                  <select value={numY} onChange={(e) => setY(e.target.value)} className={selectCls}>
                    {numCols.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {uji === "uji-t" && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-slate-700">Kelompok (kategori)</span>
                  <select value={grp} onChange={(e) => setGroup(e.target.value)} className={selectCls}>
                    {catCols.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-slate-700">Nilai (angka)</span>
                  <select value={numX} onChange={(e) => setX(e.target.value)} className={selectCls}>
                    {numCols.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {uji === "chi-square" && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-slate-700">Kolom A (kategori)</span>
                  <select value={catA} onChange={(e) => setX(e.target.value)} className={selectCls}>
                    {catCols.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-slate-700">Kolom B (kategori)</span>
                  <select value={catB} onChange={(e) => setY(e.target.value)} className={selectCls}>
                    {catCols.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <PrimaryButton onClick={hitung} disabled={busy}>
              Hitung
            </PrimaryButton>
          </div>

          {err && (
            <div className="mt-3">
              <Notice>{err}</Notice>
            </div>
          )}

          {hasil && <HasilUji hasil={hasil} />}
        </>
      )}

      {!dataset && (
        <p className="mt-4 text-sm text-slate-600">
          Data CSV tidak pernah dikirim ke server. Semua angka dihitung di perangkat ini.
        </p>
      )}
    </GlassCard>
  );
}
