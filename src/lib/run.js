import { describe as describeCol, tTestIndependent, pearson, regression, chiSquare } from "./stat.js";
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
  throw new Error("Uji tidak dikenal.");
}
