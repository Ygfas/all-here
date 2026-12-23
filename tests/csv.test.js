import { describe, it, expect } from "vitest";
import { parseCsv } from "../src/lib/csv.js";

describe("parseCsv", () => {
  it("mendeteksi header, tipe kolom, dan koma desimal", () => {
    const { columns, rows } = parseCsv('nama,nilai\nA,1\nB,"2,5"\n');
    expect(columns.map((c) => c.name)).toEqual(["nama", "nilai"]);
    expect(columns.find((c) => c.name === "nilai").type).toBe("number");
    expect(columns.find((c) => c.name === "nama").type).toBe("string");
    expect(rows).toHaveLength(2);
    expect(rows[1].nilai).toBe(2.5);
    expect(rows[0].nilai).toBe(1);
  });

  it("menghormati field ber-kutip yang berisi koma", () => {
    const { rows } = parseCsv('nama,catatan\nA,"suka, sekali"\n');
    expect(rows[0].catatan).toBe("suka, sekali");
  });

  it("membuang baris kosong", () => {
    const { rows } = parseCsv("a,b\n1,2\n\n\n3,4\n");
    expect(rows).toHaveLength(2);
  });

  it("menolak CSV kosong", () => {
    expect(() => parseCsv("")).toThrow(/kosong/i);
    expect(() => parseCsv("   \n ")).toThrow(/kosong/i);
  });

  it("menolak lebih dari 2.000 baris", () => {
    const lines = ["a,b"];
    for (let i = 0; i < 2001; i++) lines.push(`${i},${i + 1}`);
    expect(() => parseCsv(lines.join("\n"))).toThrow(/2\.000 baris/);
  });

  it("menolak lebih dari 30 kolom", () => {
    const header = Array.from({ length: 31 }, (_, i) => `k${i}`).join(",");
    const row = Array.from({ length: 31 }, () => "1").join(",");
    expect(() => parseCsv(`${header}\n${row}`)).toThrow(/30 kolom/);
  });
});
