"use client";

import { useState } from "react";
import { copyText } from "@/lib/local.js";
import { NeuButton } from "./ui.jsx";

const num = (v, d = 2) =>
  typeof v === "number" && Number.isFinite(v) ? v.toFixed(d).replace(".", ",") : "–";

function Bars({ items }) {
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 1e-9);
  return (
    <div className="space-y-2" aria-label="Grafik batang">
      {items.map((it) => (
        <div key={it.label} className="flex items-center gap-3 text-sm">
          <span className="w-28 shrink-0 truncate text-slate-600" title={it.label}>
            {it.label}
          </span>
          <div className="h-5 flex-1 overflow-hidden rounded-full bg-slate-200/70">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500"
              style={{ width: `${Math.max(2, (Math.abs(it.value) / max) * 100)}%` }}
            />
          </div>
          <span className="w-14 shrink-0 text-right font-semibold text-slate-800">{num(it.value)}</span>
        </div>
      ))}
    </div>
  );
}

function Scatter({ points, line }) {
  const W = 320;
  const H = 190;
  const pad = 28;
  if (!points.length) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const sx = (x) => pad + ((x - x0) / (x1 - x0 || 1)) * (W - pad * 2);
  const sy = (y) => H - pad - ((y - y0) / (y1 - y0 || 1)) * (H - pad * 2);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-48 w-full" role="img" aria-label="Diagram sebar">
      <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="#cbd5e1" />
      <line x1={pad} y1={pad} x2={pad} y2={H - pad} stroke="#cbd5e1" />
      {line && (
        <line
          x1={sx(x0)}
          y1={sy(line.a + line.b * x0)}
          x2={sx(x1)}
          y2={sy(line.a + line.b * x1)}
          stroke="#4f46e5"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
      )}
      {points.map((p, i) => (
        <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="4" fill="#0891b2" opacity="0.85" />
      ))}
    </svg>
  );
}

function Tabel({ head, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-xs uppercase tracking-wide text-slate-500">
            {head.map((h) => (
              <th key={h} className="py-1.5 pr-4 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-200/70">
              {r.map((c, j) => (
                <td key={j} className="py-1.5 pr-4 text-slate-800">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function IsiSatu({ item }) {
  const { test, res, teks, points } = item;
  if (test === "deskriptif") {
    return (
      <div className="space-y-2">
        <TableWrap>
          <Tabel
            head={["n", "rata-rata", "sd", "median", "min", "maks"]}
            rows={[[res.n, num(res.mean), num(res.sd), num(res.median), num(res.min), num(res.max)]]}
          />
        </TableWrap>
      </div>
    );
  }
  if (test === "uji-t") {
    return (
      <>
        <TableWrap>
          <Tabel
            head={["kelompok", "n", "rata-rata"]}
            rows={res.groups.map((g, i) => [g, i === 0 ? res.n1 : res.n2, num(i === 0 ? res.m1 : res.m2)])}
          />
        </TableWrap>
        <Bars
          items={res.groups.map((g, i) => ({ label: g, value: i === 0 ? res.m1 : res.m2 }))}
        />
        <TableWrap>
          <Tabel
            head={["t", "df", "p", "d (Cohen)"]}
            rows={[[num(res.t), res.df, res.p < 0.001 ? "< 0,001" : num(res.p, 3), num(res.d)]]}
          />
        </TableWrap>
      </>
    );
  }
  if (test === "pearson") {
    return (
      <>
        {points && <Scatter points={points} />}
        <TableWrap>
          <Tabel head={["n", "r", "t", "df", "p"]} rows={[[res.n, num(res.r), num(res.t), res.df, res.p < 0.001 ? "< 0,001" : num(res.p, 3)]]} />
        </TableWrap>
      </>
    );
  }
  if (test === "regresi") {
    return (
      <>
        {points && <Scatter points={points} line={{ a: res.intercept, b: res.slope }} />}
        <TableWrap>
          <Tabel
            head={["slope", "intercept", "R²", "F", "df", "p"]}
            rows={[[num(res.slope, 3), num(res.intercept, 3), num(res.r2), num(res.F), `${res.df1}, ${res.df2}`, res.p < 0.001 ? "< 0,001" : num(res.p, 3)]]}
          />
        </TableWrap>
      </>
    );
  }
  if (test === "chi-square") {
    return (
      <>
        <TableWrap>
          <Tabel
            head={["", ...res.cols]}
            rows={res.rows.map((rname, i) => [rname, ...res.table[i]])}
          />
        </TableWrap>
        <Bars
          items={res.rows.map((rname, i) => ({
            label: rname,
            value: res.table[i].reduce((a, b) => a + b, 0),
          }))}
        />
        <TableWrap>
          <Tabel head={["χ²", "df", "p", "V (Cramér)"]} rows={[[num(res.chi2), res.df, res.p < 0.001 ? "< 0,001" : num(res.p, 3), num(res.cramersV)]]} />
        </TableWrap>
      </>
    );
  }
  const pCell = (p) => (p < 0.001 ? "< 0,001" : num(p, 3));
  if (test === "shapiro") {
    return (
      <TableWrap>
        <Tabel head={["kolom", "n", "W", "p"]} rows={[[res.name, res.n, num(res.W, 4), pCell(res.p)]]} />
      </TableWrap>
    );
  }
  if (test === "levene") {
    return (
      <TableWrap>
        <Tabel
          head={["kelompok", "F", "df1", "df2", "p"]}
          rows={[[res.groups.join(", "), num(res.F, 3), res.df1, res.df2, pCell(res.p)]]}
        />
      </TableWrap>
    );
  }
  if (test === "reliabilitas") {
    return (
      <>
        <TableWrap>
          <Tabel head={["butir", "responden", "alpha"]} rows={[[res.k, res.n, num(res.alpha, 3)]]} />
        </TableWrap>
        <TableWrap>
          <Tabel
            head={["item", "r item-total", "p", "status"]}
            rows={res.itemTotal.map((it) => [it.col, num(it.r, 3), pCell(it.p), it.p < 0.05 ? "signifikan" : "belum"])}
          />
        </TableWrap>
      </>
    );
  }
  if (test === "spearman") {
    return (
      <TableWrap>
        <Tabel head={["n", "ρ", "t", "df", "p"]} rows={[[res.n, num(res.rho, 3), num(res.t, 3), res.df, pCell(res.p)]]} />
      </TableWrap>
    );
  }
  if (test === "mann-whitney") {
    return (
      <TableWrap>
        <Tabel
          head={["kelompok", "n1", "n2", "U", "z", "p", "r"]}
          rows={[[res.groups.join(" vs "), res.n1, res.n2, num(res.U, 1), num(res.z), pCell(res.p), num(res.r, 3)]]}
        />
      </TableWrap>
    );
  }
  if (test === "wilcoxon") {
    return (
      <TableWrap>
        <Tabel
          head={["n", "W+", "W-", "T", "z", "p", "r"]}
          rows={[[res.n, num(res.wp, 1), num(res.wm, 1), num(res.T, 1), num(res.z), pCell(res.p), num(res.r, 3)]]}
        />
      </TableWrap>
    );
  }
  if (test === "paired-t") {
    return (
      <TableWrap>
        <Tabel
          head={["n", "selisih rata-rata", "sd selisih", "t", "df", "p", "d"]}
          rows={[[res.n, num(res.meanDiff, 3), num(res.sdDiff, 3), num(res.t), res.df, pCell(res.p), num(res.d, 3)]]}
        />
      </TableWrap>
    );
  }
  if (test === "welch") {
    return (
      <>
        <TableWrap>
          <Tabel
            head={["kelompok", "n", "rata-rata"]}
            rows={res.groups.map((g, i) => [g, i === 0 ? res.n1 : res.n2, num(i === 0 ? res.m1 : res.m2)])}
          />
        </TableWrap>
        <TableWrap>
          <Tabel
            head={["t", "df", "p", "d"]}
            rows={[[num(res.t), num(res.df, 2), pCell(res.p), num(res.d, 3)]]}
          />
        </TableWrap>
      </>
    );
  }
  if (test === "anova-posthoc") {
    return (
      <>
        <TableWrap>
          <Tabel
            head={["kelompok", "F", "df1", "df2", "p", "η²"]}
            rows={[[res.groups.join(", "), num(res.F, 3), res.df1, res.df2, pCell(res.p), num(res.eta2, 3)]]}
          />
        </TableWrap>
        <TableWrap>
          <Tabel
            head={["pasangan", "selisih", "t", "p (Bonferroni)", "status"]}
            rows={(res.pasangan ?? []).map((x) => [
              `${x.a} vs ${x.b}`,
              num(x.selisih),
              num(x.t, 3),
              pCell(x.p),
              x.signifikan ? "signifikan" : "tidak",
            ])}
          />
        </TableWrap>
      </>
    );
  }
  if (test === "anova") {
    return (
      <>
        <TableWrap>
          <Tabel
            head={["kelompok", "F", "df1", "df2", "p", "η²"]}
            rows={[[res.groups.join(", "), num(res.F, 3), res.df1, res.df2, pCell(res.p), num(res.eta2, 3)]]}
          />
        </TableWrap>
        <TableWrap>
          <Tabel
            head={["kelompok", "rata-rata"]}
            rows={res.groups.map((g, i) => [g, num(res.means[i])])}
          />
        </TableWrap>
      </>
    );
  }
  return null;
}

function TableWrap({ children }) {
  return <div className="neu-inset mt-3 overflow-x-auto p-3">{children}</div>;
}

/** hasil: [{ test, res, teks, points? }] + judul opsional */
export default function HasilUji({ hasil, judul }) {
  const [copied, setCopied] = useState(false);
  if (!hasil?.length) return null;

  async function salin() {
    const ok = await copyText(hasil.map((h) => h.teks).filter(Boolean).join("\n\n"));
    setCopied(ok);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mt-4 space-y-4">
      {judul && <p className="text-sm font-semibold text-slate-700">{judul}</p>}
      {hasil.map((item, i) => (
        <div key={i} className="neu p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900">
              {item.test === "deskriptif" ? `Deskriptif · ${item.res.name}` : labelUji(item.test)}
            </span>
          </div>
          <IsiSatu item={item} />
          {item.teks && (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{item.teks}</p>
          )}
        </div>
      ))}
      <div className="flex items-center gap-3">
        <NeuButton onClick={salin}>{copied ? "Tersalin" : "Salin interpretasi"}</NeuButton>
        <span className="text-xs text-slate-500">Periksa ulang sebelum ditempel ke skripsi.</span>
      </div>
    </div>
  );
}

function labelUji(test) {
  return (
    {
      "uji-t": "Uji t independen",
      pearson: "Korelasi Pearson",
      regresi: "Regresi linear sederhana",
      "chi-square": "Chi-square",
      deskriptif: "Deskriptif",
      shapiro: "Normalitas (Shapiro-Wilk)",
      levene: "Homogenitas (Levene)",
      reliabilitas: "Reliabilitas & validitas (Cronbach)",
      spearman: "Korelasi Spearman",
      "mann-whitney": "Mann-Whitney U",
      wilcoxon: "Wilcoxon berpasangan",
      anova: "ANOVA satu arah",
      "paired-t": "Uji t berpasangan",
      welch: "Uji t Welch (varians beda)",
      "anova-posthoc": "ANOVA + uji lanjutan (Bonferroni)",
    }[test] ?? test
  );
}
