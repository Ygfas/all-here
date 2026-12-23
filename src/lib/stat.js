import jStat from "jstat";

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};

function numeric(rows, col) {
  const out = [];
  for (const r of rows) {
    const v = r[col];
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new Error(`Kolom "${col}" harus berisi angka.`);
    }
    out.push(v);
  }
  if (!out.length) throw new Error(`Kolom "${col}" kosong.`);
  return out;
}

function sums(xs, ys) {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  return { n, mx, my, sxy, sxx, syy };
}

export function describe(values) {
  const a = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (!a.length) throw new Error("Tidak ada angka untuk diringkas.");
  return { n: a.length, mean: mean(a), sd: sd(a), min: Math.min(...a), max: Math.max(...a), median: median(a) };
}

/** Uji t dua kelompok bebas, varians dianggap sama (pooled). */
export function tTestIndependent(rows, groupCol, valueCol) {
  const groups = [];
  const map = new Map();
  for (const r of rows) {
    const v = r[valueCol];
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`Kolom "${valueCol}" harus berisi angka.`);
    const g = String(r[groupCol] ?? "").trim() || "(kosong)";
    if (!map.has(g)) {
      map.set(g, []);
      groups.push(g);
    }
    map.get(g).push(v);
  }
  if (groups.length !== 2) {
    throw new Error(`Uji t butuh tepat 2 kelompok pada kolom "${groupCol}" (ditemukan ${groups.length}).`);
  }
  const [g1, g2] = groups;
  const a = map.get(g1);
  const b = map.get(g2);
  if (a.length < 2 || b.length < 2) throw new Error("Setiap kelompok butuh minimal 2 data.");

  const n1 = a.length;
  const n2 = b.length;
  const m1 = mean(a);
  const m2 = mean(b);
  const s1 = sd(a);
  const s2 = sd(b);
  const df = n1 + n2 - 2;
  const sp2 = ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / df;
  if (sp2 === 0) throw new Error("Kedua kelompok tidak punya variasi (semua nilainya sama).");

  const se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
  const t = (m1 - m2) / se;
  const p = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  const d = (m1 - m2) / Math.sqrt(sp2);
  return { groups: [g1, g2], n1, n2, m1, m2, t, df, p, d };
}

export function pearson(rows, x, y) {
  const xs = numeric(rows, x);
  const ys = numeric(rows, y);
  if (xs.length !== ys.length) throw new Error("Panjang kedua kolom berbeda.");
  if (xs.length < 3) throw new Error("Butuh minimal 3 data untuk korelasi.");
  const { n, sxy, sxx, syy } = sums(xs, ys);
  if (sxx === 0 || syy === 0) throw new Error("Salah satu kolom tidak punya variasi.");
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const df = n - 2;
  const sempurna = Math.abs(r) >= 1 - 1e-12;
  const t = sempurna ? 999 : r * Math.sqrt((n - 2) / (1 - r * r));
  const p = sempurna ? 0 : 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  return { n, r, t, df, p };
}

export function regression(rows, x, y) {
  const xs = numeric(rows, x);
  const ys = numeric(rows, y);
  if (xs.length !== ys.length) throw new Error("Panjang kedua kolom berbeda.");
  if (xs.length < 3) throw new Error("Butuh minimal 3 data untuk regresi.");
  const { n, mx, my, sxy, sxx, syy } = sums(xs, ys);
  if (sxx === 0) throw new Error(`Kolom "${x}" tidak punya variasi.`);
  if (syy === 0) throw new Error(`Kolom "${y}" tidak punya variasi.`);
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const r2 = Math.min(1, (sxy * sxy) / (sxx * syy));
  const df1 = 1;
  const df2 = n - 2;
  const sempurna = r2 >= 1 - 1e-12;
  const F = sempurna ? 999 : r2 / ((1 - r2) / df2);
  const p = sempurna ? 0 : 1 - jStat.centralF.cdf(F, df1, df2);
  return { n, slope, intercept, r2, F, df1, df2, p };
}

export function chiSquare(rows, colA, colB) {
  const rowNames = [];
  const colNames = [];
  const count = new Map();
  for (const r of rows) {
    const a = String(r[colA] ?? "").trim();
    const b = String(r[colB] ?? "").trim();
    if (!a || !b) continue;
    if (!rowNames.includes(a)) rowNames.push(a);
    if (!colNames.includes(b)) colNames.push(b);
    const key = `${a}\u0000${b}`;
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  if (rowNames.length < 2 || colNames.length < 2) {
    throw new Error("Chi-square butuh minimal 2 kategori di setiap kolom.");
  }

  const table = rowNames.map((a) => colNames.map((b) => count.get(`${a}\u0000${b}`) ?? 0));
  const rowTotals = table.map((r) => r.reduce((s, x) => s + x, 0));
  const colTotals = colNames.map((_, j) => table.reduce((s, r) => s + r[j], 0));
  const n = rowTotals.reduce((s, x) => s + x, 0);
  if (rowTotals.includes(0) || colTotals.includes(0)) throw new Error("Setiap kategori harus punya data.");

  const expected = rowNames.map((_, i) => colNames.map((_, j) => (rowTotals[i] * colTotals[j]) / n));
  let chi2 = 0;
  for (let i = 0; i < rowNames.length; i++) {
    for (let j = 0; j < colNames.length; j++) {
      chi2 += (table[i][j] - expected[i][j]) ** 2 / expected[i][j];
    }
  }
  const df = (rowNames.length - 1) * (colNames.length - 1);
  const p = 1 - jStat.chisquare.cdf(chi2, df);
  const cramersV = Math.sqrt(chi2 / (n * (Math.min(rowNames.length, colNames.length) - 1)));
  return { chi2, df, p, cramersV, table, expected, rows: rowNames, cols: colNames };
}
