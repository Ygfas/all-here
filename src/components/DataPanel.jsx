"use client";

import { useState } from "react";
import Papa from "papaparse";
import { FiCheck, FiDownload, FiRotateCcw } from "react-icons/fi";
import { parseCsv } from "@/lib/csv.js";
import { rapikanData } from "@/lib/clean.js";
import { runSpec } from "@/lib/run.js";
import { saveDataset } from "@/lib/local.js";
import HasilUji from "./HasilUji.jsx";
import PilihUji from "./PilihUji.jsx";
import { toast } from "./umpan.jsx";
import { GlassCard, Notice, NeuButton, PanelTitle, PrimaryButton } from "./ui.jsx";

const TESTS = [
  { id: "deskriptif", label: "Deskriptif (ringkasan)" },
  { id: "pearson", label: "Korelasi Pearson" },
  { id: "regresi", label: "Regresi linear" },
  { id: "uji-t", label: "Uji t independen" },
  { id: "chi-square", label: "Chi-square" },
  { id: "shapiro", label: "Normalitas (Shapiro-Wilk)" },
  { id: "levene", label: "Homogenitas (Levene)" },
  { id: "reliabilitas", label: "Reliabilitas & validitas (Cronbach)" },
  { id: "spearman", label: "Korelasi Spearman" },
  { id: "mann-whitney", label: "Mann-Whitney U" },
  { id: "wilcoxon", label: "Wilcoxon (berpasangan)" },
  { id: "anova", label: "ANOVA satu arah" },
  { id: "paired-t", label: "Uji t berpasangan" },
  { id: "welch", label: "Uji t Welch (varians beda)" },
  { id: "anova-posthoc", label: "ANOVA + uji lanjutan (Bonferroni)" },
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
  const [rapi, setRapi] = useState({ trim: true, desimalKoma: true, paksaAngka: false, buangKosong: true, buangDuplikat: true });
  const [isiKosong, setIsiKosong] = useState("tidak");
  const [kolomAngka, setKolomAngka] = useState([]);
  const [calon, setCalon] = useState(null);
  const [laporan, setLaporan] = useState(null);
  const [asli, setAsli] = useState(null);
  const [colsMulti, setColsMulti] = useState([]);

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
    setCalon(null);
    setLaporan(null);
    setAsli(null);
    setKolomAngka([]);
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
    if (v === "reliabilitas" && dataset) {
      setColsMulti(dataset.columns.filter((c) => c.type === "number").map((c) => c.name));
    }
  }

  const stringCols = dataset ? dataset.columns.filter((c) => c.type === "string").map((c) => c.name) : [];

  function pratinjauRapi() {
    setErr("");
    setCatatan("");
    const hasil = rapikanData(dataset, { ...rapi, kolomAngka, isiKosong });
    setCalon(hasil.dataset);
    setLaporan(hasil.laporan);
  }

  function terapkanRapi() {
    if (!calon) return;
    setAsli(dataset);
    setDataset(calon);
    const ok = saveDataset(projectId, calon);
    if (!ok) setCatatan("Dataset bersih di atas 1,5 MB, jadi hanya disimpan di memori.");
    setCalon(null);
    setHasil(null);
    toast("Pembersihan diterapkan — lanjut pilih uji di bawah atau unduh CSV.");
  }

  function batalkanRapi() {
    setCalon(null);
    setLaporan(null);
  }

  function kembalikanAsli() {
    if (!asli) return;
    setDataset(asli);
    saveDataset(projectId, asli);
    setAsli(null);
    setHasil(null);
    setCalon(null);
    setLaporan(null);
    toast("Data asli dikembalikan.");
  }

  function unduhCsv() {
    const fields = dataset.columns.map((c) => c.name);
    const data = dataset.rows.map((r) => fields.map((f) => r[f] ?? ""));
    const csv = Papa.unparse({ fields, data });
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${dataset.name || "data"}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const teksLaporan = (l) => {
    if (!l) return "";
    const parts = [`${l.totalAwal} → ${l.sisaBaris} baris`];
    if (l.duplikat) parts.push(`${l.duplikat} duplikat`);
    if (l.kosong) parts.push(`${l.kosong} kosong`);
    const na = Object.entries(l.nonAngka).filter(([, n]) => n > 0);
    if (na.length) parts.push(`non-angka: ${na.map(([k, n]) => `${k} ${n}`).join(", ")}`);
    const di = Object.entries(l.diisi);
    if (di.length) parts.push(`diisi: ${di.map(([k, n]) => `${k} ${n}`).join(", ")}`);
    if (l.kolomAngkaBaru.length) parts.push(`jadi angka: ${l.kolomAngkaBaru.join(", ")}`);
    return parts.join(" · ");
  };

  function hitung() {
    setErr("");
    let spec;
    if (uji === "deskriptif") spec = { test: "deskriptif" };
    else if (uji === "pearson" || uji === "regresi" || uji === "spearman" || uji === "wilcoxon" || uji === "paired-t") {
      if (!numX || !numY || numX === numY) return setErr("Butuh dua kolom angka yang berbeda.");
      spec = { test: uji, x: numX, y: numY };
    } else if (uji === "uji-t" || uji === "levene" || uji === "mann-whitney" || uji === "anova" || uji === "welch" || uji === "anova-posthoc") {
      if (!grp || !numX) return setErr("Butuh satu kolom kategori dan satu kolom angka.");
      spec = { test: uji, group: grp, value: numX };
    } else if (uji === "shapiro") {
      if (!numX) return setErr("Pilih satu kolom angka.");
      spec = { test: "shapiro", col: numX };
    } else if (uji === "reliabilitas") {
      const pilih = colsMulti.filter((c) => numCols.includes(c));
      if (pilih.length < 2) return setErr("Pilih minimal 2 kolom angka (butir kuesioner).");
      spec = { test: "reliabilitas", cols: pilih };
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

          <div className="neu-inset mt-4 p-4">
            <p className="section-label">Rapikan data</p>
            <div className="mt-2 grid gap-1.5 text-sm text-slate-700 sm:grid-cols-2">
              {[
                ["trim", "Rapikan spasi"],
                ["desimalKoma", "Koma desimal → titik"],
                ["buangKosong", "Buang baris kosong"],
                ["buangDuplikat", "Buang baris duplikat"],
                ["paksaAngka", "Paksa angka di kolom"],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={rapi[key]}
                    onChange={(e) => setRapi((r) => ({ ...r, [key]: e.target.checked }))}
                    className="accent-indigo-600"
                  />
                  {label}
                </label>
              ))}
            </div>
            {rapi.paksaAngka && (
              <div className="mt-2">
                <p className="text-xs font-medium text-slate-600">Kolom yang dipaksa jadi angka (nilai lain dikosongkan):</p>
                {stringCols.length ? (
                  <div className="mt-1 flex flex-wrap gap-2">
                    {stringCols.map((c) => {
                      const on = kolomAngka.includes(c);
                      return (
                        <label key={c} className="flex items-center gap-1.5 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={(e) =>
                              setKolomAngka((arr) => (e.target.checked ? [...arr, c] : arr.filter((x) => x !== c)))
                            }
                            className="accent-indigo-600"
                          />
                          {c}
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Tidak ada kolom teks tersisa.</p>
                )}
              </div>
            )}
            <label className="mt-3 block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Sel kosong</span>
              <select
                value={isiKosong}
                onChange={(e) => setIsiKosong(e.target.value)}
                aria-label="Isi sel kosong"
                className={selectCls}
              >
                <option value="tidak">Biarkan kosong</option>
                <option value="hapus">Hapus baris yang ada sel kosong</option>
                <option value="mean">Isi rata-rata (angka)</option>
                <option value="median">Isi median (angka)</option>
                <option value="modus">Isi modus (angka & teks)</option>
              </select>
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <NeuButton onClick={pratinjauRapi} disabled={rapi.paksaAngka && kolomAngka.length === 0}>
                Pratinjau pembersihan
              </NeuButton>
              {calon && (
                <>
                  <NeuButton onClick={terapkanRapi}>
                    <FiCheck className="mr-1 inline h-3.5 w-3.5" /> Terapkan
                  </NeuButton>
                  <NeuButton onClick={batalkanRapi}>
                    <FiRotateCcw className="mr-1 inline h-3.5 w-3.5" /> Batal
                  </NeuButton>
                </>
              )}
              {asli && (
                <NeuButton onClick={kembalikanAsli}>
                  <FiRotateCcw className="mr-1 inline h-3.5 w-3.5" /> Kembalikan data asli
                </NeuButton>
              )}
              <NeuButton onClick={unduhCsv}>
                <FiDownload className="mr-1 inline h-3.5 w-3.5" /> Unduh CSV
              </NeuButton>
            </div>
            {laporan && (
              <div className="mt-3">
                <Notice tone="info">{teksLaporan(laporan)}</Notice>
              </div>
            )}
            {calon && (
              <div className="neu-inset mt-3 overflow-x-auto p-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-500">
                      {calon.columns.slice(0, 6).map((c) => (
                        <th key={c.name} className="py-1 pr-3 font-semibold">
                          {c.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {calon.rows.slice(0, 5).map((r, i) => (
                      <tr key={i} className="border-t border-slate-200/70">
                        {calon.columns.slice(0, 6).map((c) => (
                          <td key={c.name} className="py-1 pr-3 text-slate-800">
                            {String(r[c.name] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-3">
            <p className="section-label">Uji statistik</p>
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

            <details className="neu p-3">
              <summary className="cursor-pointer text-sm font-semibold text-slate-800">
                Bingung pilih uji? Bantu saya
              </summary>
              <div className="mt-3">
                <PilihUji onPilih={gantiUji} />
              </div>
            </details>

            {(uji === "pearson" || uji === "regresi" || uji === "spearman" || uji === "wilcoxon" || uji === "paired-t") && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-slate-700">
                    {uji === "regresi" ? "X (prediktor)" : uji === "wilcoxon" || uji === "paired-t" ? "Pengukuran 1" : "Kolom X"}
                  </span>
                  <select value={numX} onChange={(e) => setX(e.target.value)} className={selectCls}>
                    {numCols.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block font-medium text-slate-700">
                    {uji === "regresi" ? "Y (respons)" : uji === "wilcoxon" || uji === "paired-t" ? "Pengukuran 2" : "Kolom Y"}
                  </span>
                  <select value={numY} onChange={(e) => setY(e.target.value)} className={selectCls}>
                    {numCols.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {uji === "shapiro" && (
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-slate-700">Kolom angka</span>
                <select value={numX} onChange={(e) => setX(e.target.value)} className={selectCls}>
                  {numCols.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            )}

            {uji === "reliabilitas" && (
              <div>
                <p className="mb-1 text-sm font-medium text-slate-700">Butir kuesioner (kolom angka)</p>
                <div className="flex flex-wrap gap-2">
                  {numCols.map((c) => {
                    const on = colsMulti.includes(c);
                    return (
                      <label key={c} className="flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={(e) =>
                            setColsMulti((arr) => (e.target.checked ? [...arr, c] : arr.filter((x) => x !== c)))
                          }
                          className="accent-indigo-600"
                        />
                        {c}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {(uji === "uji-t" || uji === "levene" || uji === "mann-whitney" || uji === "anova" || uji === "welch" || uji === "anova-posthoc") && (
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
