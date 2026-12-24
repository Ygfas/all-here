import jStat from "jstat";

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const variance = (a) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1);
};
const poly = (coeffs, x) => {
  let r = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) r = r * x + coeffs[i];
  return r;
};
const normInv = (p) => jStat.normal.inv(p, 0, 1);
const normCdf = (z) => jStat.normal.cdf(z, 0, 1);

export function shapiroWilk(values) {
  const x = values.filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => a - b);
  const n = x.length;
  if (n < 3) throw new Error("Shapiro-Wilk butuh minimal 3 angka.");
  if (n > 5000) throw new Error("Shapiro-Wilk di app ini maksimal 5.000 angka.");
  const range = x[n - 1] - x[0];
  if (range === 0) throw new Error("Semua nilai sama; tidak ada variasi.");

  const c1 = [0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056];
  const c2 = [0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633];
  let a;
  if (n === 3) {
    a = [-Math.SQRT1_2, 0, Math.SQRT1_2];
  } else {
    const m = Array.from({ length: n }, (_, i) => normInv((i + 1 - 0.375) / (n + 0.25)));
    const sumM2 = m.reduce((s, v) => s + v * v, 0);
    const u = 1 / Math.sqrt(n);
    const raw = m.map((v) => v / Math.sqrt(sumM2));
    a = [...raw];
    if (n >= 6) {
      const an = raw[n - 1] + poly(c1, u);
      const an1 = raw[n - 2] + poly(c2, u);
      const phi = (sumM2 - 2 * m[n - 1] ** 2 - 2 * m[n - 2] ** 2) / (1 - 2 * an * an - 2 * an1 * an1);
      const eps = Math.sqrt(phi);
      for (let i = 2; i < n - 2; i++) a[i] = m[i] / eps;
      a[n - 1] = an;
      a[0] = -an;
      a[n - 2] = an1;
      a[1] = -an1;
    } else {
      const an = raw[n - 1] + poly(c1, u);
      const phi = (sumM2 - 2 * m[n - 1] ** 2) / (1 - 2 * an * an);
      const eps = Math.sqrt(phi);
      for (let i = 1; i < n - 1; i++) a[i] = m[i] / eps;
      a[n - 1] = an;
      a[0] = -an;
    }
  }

  const mx = mean(x);
  let s2 = 0;
  let b = 0;
  for (let i = 0; i < n; i++) {
    s2 += (x[i] - mx) ** 2;
    b += a[i] * x[i];
  }
  const W = Math.min(1, Math.max(0, (b * b) / s2));
  let p;
  if (n === 3) {
    p = Math.max(0, Math.min(1, (6 / Math.PI) * (Math.asin(Math.sqrt(W)) - 1.0471975511965976)));
  } else if (W >= 1) {
    p = 1;
  } else if (n <= 11) {
    const gamma = 0.459 * n - 2.273;
    const l = Math.log(1 - W);
    if (l >= gamma) {
      p = 1;
    } else {
      const y = -Math.log(gamma - l);
      const mu = poly([0.544, -0.39978, 0.025054, -0.0006714], n);
      const sigma = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
      p = 1 - normCdf((y - mu) / sigma);
    }
  } else {
    const xl = Math.log(n);
    const y = Math.log(1 - W);
    const mu = poly([-1.5861, -0.31082, -0.083751, 0.0038915], xl);
    const sigma = Math.exp(poly([-0.4803, -0.082676, 0.0030302], xl));
    p = 1 - normCdf((y - mu) / sigma);
  }
  return { n, W, p };
}

const angka = (rows, col) => {
  const out = [];
  for (const r of rows) {
    const v = r[col];
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`Kolom "${col}" harus berisi angka.`);
    out.push(v);
  }
  if (!out.length) throw new Error(`Kolom "${col}" kosong.`);
  return out;
};

/** Levene (center = rata-rata): z_ij = |x_ij - mean_i| lalu ANOVA satu arah pada z. */
export function levene(rows, groupCol, valueCol) {
  const map = new Map();
  for (const r of rows) {
    const v = r[valueCol];
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`Kolom "${valueCol}" harus berisi angka.`);
    const g = String(r[groupCol] ?? "").trim() || "(kosong)";
    if (!map.has(g)) map.set(g, []);
    map.get(g).push(v);
  }
  const groups = [...map.entries()].map(([g, vals]) => ({ g, z: vals.map((v) => Math.abs(v - mean(vals))) }));
  if (groups.length < 2) throw new Error(`Levene butuh minimal 2 kelompok pada kolom "${groupCol}".`);
  for (const gr of groups) if (gr.z.length < 2) throw new Error("Setiap kelompok butuh minimal 2 data.");

  const all = groups.flatMap((gr) => gr.z);
  const N = all.length;
  const k = groups.length;
  const grand = mean(all);
  let ssb = 0;
  let ssw = 0;
  for (const gr of groups) {
    const mg = mean(gr.z);
    ssb += gr.z.length * (mg - grand) ** 2;
    for (const z of gr.z) ssw += (z - mg) ** 2;
  }
  const df1 = k - 1;
  const df2 = N - k;
  if (ssw === 0) return { groups: groups.map((g) => g.g), F: 0, df1, df2, p: 1 };
  const F = (ssb / df1) / (ssw / df2);
  const p = 1 - jStat.centralF.cdf(F, df1, df2);
  return { groups: groups.map((g) => g.g), F, df1, df2, p };
}

function pearsonArrays(xs, ys) {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (sxx === 0 || syy === 0) return { n, r: 0, p: 1 };
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const df = n - 2;
  const sempurna = Math.abs(r) >= 1 - 1e-12;
  const t = sempurna ? 999 : r * Math.sqrt((n - 2) / (1 - r * r));
  const p = sempurna ? 0 : 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  return { n, r, p };
}

/** Cronbach alpha + r item-total (item vs total tanpa dikurangi item). */
export function cronbachAlpha(rows, cols) {
  if (!Array.isArray(cols) || cols.length < 2) throw new Error("Reliabilitas butuh minimal 2 kolom angka.");
  const items = cols.map((c) => angka(rows, c));
  const n = items[0].length;
  if (items.some((arr) => arr.length !== n)) throw new Error("Panjang kolom berbeda.");
  if (n < 2) throw new Error("Butuh minimal 2 baris data.");
  const totals = Array.from({ length: n }, (_, i) => items.reduce((s, arr) => s + arr[i], 0));
  const sumItemVar = items.reduce((s, arr) => s + variance(arr), 0);
  const totalVar = variance(totals);
  if (totalVar === 0) throw new Error("Total skor tidak punya variasi.");
  const k = items.length;
  const alpha = (k / (k - 1)) * (1 - sumItemVar / totalVar);
  const itemTotal = cols.map((col, idx) => {
    const r = pearsonArrays(items[idx], totals);
    return { col, r: r.r, p: r.p };
  });
  return { k, n, alpha, itemTotal };
}

export function rankArray(values) {
  const idx = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array(values.length);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1].v === idx[i].v) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[idx[k].i] = avg;
    i = j + 1;
  }
  return ranks;
}

export function spearman(rows, x, y) {
  const xs = angka(rows, x);
  const ys = angka(rows, y);
  if (xs.length !== ys.length) throw new Error("Panjang kedua kolom berbeda.");
  if (xs.length < 3) throw new Error("Butuh minimal 3 data untuk korelasi Spearman.");
  const rx = rankArray(xs);
  const ry = rankArray(ys);
  const { n, r, p } = pearsonArrays(rx, ry);
  const t = Math.abs(r) >= 1 - 1e-12 ? 999 : r * Math.sqrt((n - 2) / (1 - r * r));
  return { n, rho: r, t, df: n - 2, p };
}

const duaKelompok = (rows, groupCol, valueCol) => {
  const map = new Map();
  for (const r of rows) {
    const v = r[valueCol];
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`Kolom "${valueCol}" harus berisi angka.`);
    const g = String(r[groupCol] ?? "").trim() || "(kosong)";
    if (!map.has(g)) map.set(g, []);
    map.get(g).push(v);
  }
  const groups = [...map.entries()];
  if (groups.length !== 2) throw new Error(`Butuh tepat 2 kelompok pada kolom "${groupCol}" (ditemukan ${groups.length}).`);
  return groups;
};

/** Mann-Whitney U dua kelompok bebas (aproksimasi normal + koreksi ties & kontinuitas). */
export function mannWhitney(rows, groupCol, valueCol) {
  const [[g1, a], [g2, b]] = duaKelompok(rows, groupCol, valueCol);
  if (a.length < 2 || b.length < 2) throw new Error("Setiap kelompok butuh minimal 2 data.");
  const all = [...a, ...b];
  const ranks = rankArray(all);
  const n1 = a.length;
  const n2 = b.length;
  const N = n1 + n2;
  const R1 = ranks.slice(0, n1).reduce((s, v) => s + v, 0);
  const U1 = R1 - (n1 * (n1 + 1)) / 2;
  const U2 = n1 * n2 - U1;
  const U = Math.min(U1, U2);
  const tieMap = new Map();
  for (const v of all) tieMap.set(v, (tieMap.get(v) ?? 0) + 1);
  let ties = 0;
  for (const t of tieMap.values()) ties += t ** 3 - t;
  const mu = (n1 * n2) / 2;
  const sd = Math.sqrt((n1 * n2 * ((N + 1) / 12)) * (1 - ties / (N ** 3 - N)));
  if (!Number.isFinite(sd) || sd === 0) return { groups: [g1, g2], n1, n2, U, z: 0, p: 1, r: 0 };
  const z = (Math.abs(U - mu) - 0.5) / sd;
  const p = 2 * (1 - normCdf(Math.max(0, z)));
  const r = Math.max(0, z) / Math.sqrt(N);
  return { groups: [g1, g2], n1, n2, U, z, p, r };
}

/** Wilcoxon signed-rank berpasangan (aproksimasi normal + koreksi ties & kontinuitas). */
export function wilcoxon(rows, x, y) {
  const xs = angka(rows, x);
  const ys = angka(rows, y);
  if (xs.length !== ys.length) throw new Error("Panjang kedua kolom berbeda.");
  const diffs = xs.map((v, i) => v - ys[i]).filter((d) => d !== 0);
  const n = diffs.length;
  if (n < 2) throw new Error("Wilcoxon butuh minimal 2 selisih bukan nol.");
  const abs = diffs.map((d) => Math.abs(d));
  const ranks = rankArray(abs);
  let wp = 0;
  let wm = 0;
  for (let i = 0; i < n; i++) {
    if (diffs[i] > 0) wp += ranks[i];
    else wm += ranks[i];
  }
  const T = Math.min(wp, wm);
  const tieMap = new Map();
  for (const v of abs) tieMap.set(v, (tieMap.get(v) ?? 0) + 1);
  let ties = 0;
  for (const t of tieMap.values()) ties += t ** 3 - t;
  const mu = (n * (n + 1)) / 4;
  const vari = (n * (n + 1) * (2 * n + 1)) / 24 - ties / 48;
  const sd = Math.sqrt(vari);
  if (!Number.isFinite(sd) || sd === 0) return { n, wp, wm, T, z: 0, p: 1, r: 0 };
  const z = (Math.abs(T - mu) - 0.5) / sd;
  const p = 2 * (1 - normCdf(Math.max(0, z)));
  const r = Math.max(0, z) / Math.sqrt(n);
  return { n, wp, wm, T, z, p, r };
}

/** Uji t berpasangan (dua kolom numerik pada baris yang sama). */
export function pairedTTest(rows, x, y) {
  const xs = angka(rows, x);
  const ys = angka(rows, y);
  if (xs.length !== ys.length) throw new Error("Panjang kedua kolom berbeda.");
  if (xs.length < 2) throw new Error("Butuh minimal 2 pasangan data.");
  const diffs = xs.map((v, i) => v - ys[i]);
  const n = diffs.length;
  const md = mean(diffs);
  const sdd = Math.sqrt(variance(diffs));
  if (sdd === 0) throw new Error("Semua selisih pasangan sama; uji t berpasangan tidak bisa dihitung.");
  const se = sdd / Math.sqrt(n);
  const t = md / se;
  const df = n - 1;
  const p = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  return { n, meanDiff: md, sdDiff: sdd, t, df, p, d: md / sdd };
}

/** Uji t Welch: dua kelompok bebas tanpa asumsi varians sama. */
export function welchTTest(rows, groupCol, valueCol) {
  const [[g1, a], [g2, b]] = duaKelompok(rows, groupCol, valueCol);
  if (a.length < 2 || b.length < 2) throw new Error("Setiap kelompok butuh minimal 2 data.");
  const n1 = a.length;
  const n2 = b.length;
  const m1 = mean(a);
  const m2 = mean(b);
  const v1 = variance(a);
  const v2 = variance(b);
  const se2 = v1 / n1 + v2 / n2;
  if (se2 === 0) throw new Error("Kedua kelompok tidak punya variasi.");
  const t = (m1 - m2) / Math.sqrt(se2);
  const df = se2 ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1));
  const p = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  return { groups: [g1, g2], n1, n2, m1, m2, t, df, p, d: (m1 - m2) / Math.sqrt((v1 + v2) / 2) };
}

/** Uji lanjutan setelah ANOVA: pairwise t dengan pooled MSE + koreksi Bonferroni. */
export function postHocBonferroni(rows, groupCol, valueCol) {
  const map = new Map();
  for (const r of rows) {
    const v = r[valueCol];
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`Kolom "${valueCol}" harus berisi angka.`);
    const g = String(r[groupCol] ?? "").trim() || "(kosong)";
    if (!map.has(g)) map.set(g, []);
    map.get(g).push(v);
  }
  const groups = [...map.entries()].map(([g, vals]) => ({ g, vals, m: mean(vals), n: vals.length }));
  if (groups.length < 2) throw new Error(`ANOVA butuh minimal 2 kelompok pada kolom "${groupCol}".`);
  let ssw = 0;
  let N = 0;
  for (const gr of groups) {
    N += gr.n;
    for (const v of gr.vals) ssw += (v - gr.m) ** 2;
  }
  const df = N - groups.length;
  if (df < 1 || ssw === 0) throw new Error("Tidak ada variasi di dalam kelompok.");
  const mse = ssw / df;
  const pasangan = [];
  const m = groups.length;
  for (let i = 0; i < m; i++) {
    for (let j = i + 1; j < m; j++) {
      const a = groups[i];
      const b = groups[j];
      const se = Math.sqrt(mse * (1 / a.n + 1 / b.n));
      const t = (a.m - b.m) / se;
      const pRaw = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
      const pBonf = Math.min(1, pRaw * ((m * (m - 1)) / 2));
      pasangan.push({ a: a.g, b: b.g, selisih: a.m - b.m, t, p: pBonf, signifikan: pBonf < 0.05 });
    }
  }
  return { pasangan, mse, df };
}

/** ANOVA satu arah (antar-kelompok). */
export function anova(rows, groupCol, valueCol) {
  const map = new Map();
  for (const r of rows) {
    const v = r[valueCol];
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`Kolom "${valueCol}" harus berisi angka.`);
    const g = String(r[groupCol] ?? "").trim() || "(kosong)";
    if (!map.has(g)) map.set(g, []);
    map.get(g).push(v);
  }
  const groups = [...map.entries()].map(([g, vals]) => ({ g, vals }));
  if (groups.length < 2) throw new Error(`ANOVA butuh minimal 2 kelompok pada kolom "${groupCol}".`);
  for (const gr of groups) if (gr.vals.length < 2) throw new Error("Setiap kelompok butuh minimal 2 data.");
  const all = groups.flatMap((gr) => gr.vals);
  const grand = mean(all);
  const N = all.length;
  const k = groups.length;
  let ssb = 0;
  let ssw = 0;
  for (const gr of groups) {
    const mg = mean(gr.vals);
    ssb += gr.vals.length * (mg - grand) ** 2;
    for (const v of gr.vals) ssw += (v - mg) ** 2;
  }
  const df1 = k - 1;
  const df2 = N - k;
  const msb = ssb / df1;
  const msw = ssw / df2;
  if (msw === 0) throw new Error("Tidak ada variasi di dalam kelompok.");
  const F = msb / msw;
  const p = 1 - jStat.centralF.cdf(F, df1, df2);
  const eta2 = ssb / (ssb + ssw);
  return { groups: groups.map((g) => g.g), k, N, F, df1, df2, p, eta2, means: groups.map((g) => mean(g.vals)) };
}
