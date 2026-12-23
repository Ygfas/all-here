import Papa from "papaparse";

const MAX_ROWS = 2000;
const MAX_COLS = 30;
const NUM_RE = /^-?\d+([.,]\d+)?$/;

const toNumber = (s) => Number(s.replace(",", "."));
const isNumeric = (rows, name) => {
  const vals = rows.map((r) => r[name]).filter((v) => v !== "");
  return vals.length > 0 && vals.every((v) => NUM_RE.test(v));
};

/** Teks CSV → {columns:[{name,type}], rows:[{kolom: nilai}]}. Angka memakai titik di JS. */
export function parseCsv(text) {
  const raw = String(text ?? "").replace(/^\uFEFF/, "");
  if (!raw.trim()) throw new Error("File CSV kosong.");

  const parsed = Papa.parse(raw.trim(), { header: false, skipEmptyLines: "greedy" });
  const [header, ...data] = parsed.data;
  if (!header || !data.length) throw new Error("CSV tidak punya baris data.");

  const used = new Set();
  const names = header.map((h, i) => {
    let base = String(h ?? "").trim() || `kolom_${i + 1}`;
    let name = base;
    let k = 2;
    while (used.has(name)) name = `${base}_${k++}`;
    used.add(name);
    return name;
  });
  if (names.length > MAX_COLS) throw new Error(`CSV terlalu lebar: maksimal ${MAX_COLS} kolom.`);
  if (data.length > MAX_ROWS) throw new Error(`CSV terlalu panjang: maksimal 2.000 baris.`);

  const rows = data.map((cells) => {
    const row = {};
    names.forEach((name, i) => {
      row[name] = String(cells[i] ?? "").trim();
    });
    return row;
  });

  const columns = names.map((name) => ({ name, type: isNumeric(rows, name) ? "number" : "string" }));
  for (const row of rows) {
    for (const col of columns) {
      if (col.type === "number" && row[col.name] !== "") row[col.name] = toNumber(row[col.name]);
    }
  }

  return { columns, rows };
}
