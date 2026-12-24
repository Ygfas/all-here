import { describe, it, expect } from "vitest";
import { unikId, siapkanDataRestore } from "../src/lib/pemulihan.js";

describe("unikId", () => {
  it("id kosong atau duplikat diganti generator", () => {
    let i = 0;
    const gen = () => `baru${++i}`;
    expect(unikId([{ id: "a" }, { id: "a" }, { id: null }, { id: "b" }], gen).map((x) => x.id)).toEqual([
      "a",
      "baru1",
      "baru2",
      "b",
    ]);
    expect(unikId(null, gen)).toEqual([]);
  });
});

describe("siapkanDataRestore", () => {
  it("semua koleksi di-unikkan dan field lain dipertahankan", () => {
    let i = 0;
    const d = siapkanDataRestore({
      title: "Judul",
      tasks: [{ id: "x" }, { id: "x" }],
      revisions: [{ id: "x" }],
      quotes: [],
      milestones: [],
      notes: [],
      outline: [{ id: "o" }, { id: "o" }],
      admin: [{ id: "a" }],
      documents: [{ id: "d" }],
    });
    expect(d.title).toBe("Judul");
    expect(d.tasks[0].id).toBe("x");
    expect(d.tasks[1].id).not.toBe("x");
    expect(d.revisions[0].id).toBe("x");
    expect(d.outline[0].id).toBe("o");
    expect(d.outline[1].id).not.toBe("o");
    expect(d.admin[0].id).toBe("a");
    expect(d.documents[0].id).toBe("d");
  });
});
