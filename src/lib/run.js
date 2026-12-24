import { describe as describeCol, tTestIndependent, pearson, regression, chiSquare } from "./stat.js";
import { shapiroWilk, levene, cronbachAlpha, spearman, mannWhitney, wilcoxon, anova, pairedTTest, welchTTest, postHocBonferroni } from "./statlanjut.js";
import { interpret } from "./interpret.js";

const pointsOf = (rows, x, y) =>
  rows
    .filter((r) => typeof r[x] === "number" && typeof r[y] === "number")
    .map((r) => ({ x: r[x], y: r[y] }));

/** Jalankan satu spesifikasi uji dari router/panel Data. Mengembalikan array item untuk <HasilUji>. */
export function runSpec(spec, rows, columns) {
  if (spec.test === "deskriptif") {
    const numCols = spec.col ? [spec.col] : columns.filter((c) => c.type === "number").map((c) => c.name);
    if (!numCols.length) throw new Error("Tidak ada kolom angka untuk diringkas.");
    return numCols.map((name) => {
      const res = { name, ...describeCol(rows.map((r) => r[name]).filter((v) => typeof v === "number")) };
      return { test: "deskriptif", res, teks: interpret("deskriptif", res) };
    });
  }
  if (spec.test === "uji-t") {
    const res = tTestIndependent(rows, spec.group, spec.value);
    return [{ test: "uji-t", res, teks: interpret("uji-t", res) }];
  }
  if (spec.test === "pearson") {
    const res = pearson(rows, spec.x, spec.y);
    return [{ test: "pearson", res, teks: interpret("pearson", res), points: pointsOf(rows, spec.x, spec.y) }];
  }
  if (spec.test === "regresi") {
    const res = regression(rows, spec.x, spec.y);
    return [{ test: "regresi", res, teks: interpret("regresi", res), points: pointsOf(rows, spec.x, spec.y) }];
  }
  if (spec.test === "chi-square") {
    const res = chiSquare(rows, spec.a, spec.b);
    return [{ test: "chi-square", res, teks: interpret("chi-square", res) }];
  }
  if (spec.test === "shapiro") {
    const values = rows.map((r) => r[spec.col]).filter((v) => typeof v === "number" && Number.isFinite(v));
    if (!values.length) throw new Error(`Kolom "${spec.col}" kosong.`);
    const res = { name: spec.col, ...shapiroWilk(values) };
    return [{ test: "shapiro", res, teks: interpret("shapiro", res) }];
  }
  if (spec.test === "levene") {
    const res = levene(rows, spec.group, spec.value);
    return [{ test: "levene", res, teks: interpret("levene", res) }];
  }
  if (spec.test === "reliabilitas") {
    const res = cronbachAlpha(rows, spec.cols);
    return [{ test: "reliabilitas", res, teks: interpret("reliabilitas", res) }];
  }
  if (spec.test === "spearman") {
    const res = spearman(rows, spec.x, spec.y);
    return [{ test: "spearman", res, teks: interpret("spearman", res) }];
  }
  if (spec.test === "mann-whitney") {
    const res = mannWhitney(rows, spec.group, spec.value);
    return [{ test: "mann-whitney", res, teks: interpret("mann-whitney", res) }];
  }
  if (spec.test === "wilcoxon") {
    const res = wilcoxon(rows, spec.x, spec.y);
    return [{ test: "wilcoxon", res, teks: interpret("wilcoxon", res) }];
  }
  if (spec.test === "anova") {
    const res = anova(rows, spec.group, spec.value);
    return [{ test: "anova", res, teks: interpret("anova", res) }];
  }
  if (spec.test === "paired-t") {
    const res = pairedTTest(rows, spec.x, spec.y);
    return [{ test: "paired-t", res, teks: interpret("paired-t", res) }];
  }
  if (spec.test === "welch") {
    const res = welchTTest(rows, spec.group, spec.value);
    return [{ test: "welch", res, teks: interpret("welch", res) }];
  }
  if (spec.test === "anova-posthoc") {
    const res = anova(rows, spec.group, spec.value);
    res.pasangan = postHocBonferroni(rows, spec.group, spec.value).pasangan;
    return [{ test: "anova-posthoc", res, teks: interpret("anova-posthoc", res) }];
  }
  throw new Error("Uji tidak dikenal.");
}
