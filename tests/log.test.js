import { describe, it, expect } from "vitest";
import { hariWIB, ringkasLog } from "../src/lib/log.js";
import { wib } from "../src/lib/deadline.js";

const NOW = wib(2026, 12, 24, 10, 0); // 2026-12-24 10:00 WIB

describe("hariWIB", () => {
  it("format YYYY-MM-DD WIB (termasuk batas UTC)", () => {
    expect(hariWIB(NOW)).toBe("2026-12-24");
    expect(hariWIB(Date.UTC(2026, 11, 23, 20, 0))).toBe("2026-12-24"); // 24 Des 03:00 WIB
    expect(hariWIB(wib(2026, 12, 24, 0, 1))).toBe("2026-12-24");
  });
});

describe("ringkasLog", () => {
  it("streak 3 hari + hari ini + deret 14 hari", () => {
    const logs = [
      { day: "2026-12-22", words: 300, minutes: 40 },
      { day: "2026-12-23", words: 200, minutes: 30 },
      { day: "2026-12-24", words: 100, minutes: 15 },
    ];
    const r = ringkasLog(logs, NOW);
    expect(r.streak).toBe(3);
    expect(r.hariIni).toEqual({ words: 100, minutes: 15 });
    expect(r.deret).toHaveLength(14);
    expect(r.deret[0]).toEqual({ day: "2026-12-11", words: 0, minutes: 0 });
    expect(r.deret[13]).toEqual({ day: "2026-12-24", words: 100, minutes: 15 });
    expect(r.total).toBe(600);
  });

  it("hari ini kosong → streak dihitung sampai kemarin", () => {
    const logs = [
      { day: "2026-12-22", words: 300, minutes: 40 },
      { day: "2026-12-23", words: 200, minutes: 30 },
    ];
    const r = ringkasLog(logs, NOW);
    expect(r.streak).toBe(2);
    expect(r.hariIni).toEqual({ words: 0, minutes: 0 });
  });

  it("ada hari bolong → streak berhenti", () => {
    const logs = [
      { day: "2026-12-22", words: 300, minutes: 0 },
      { day: "2026-12-24", words: 50, minutes: 0 },
    ];
    expect(ringkasLog(logs, NOW).streak).toBe(1);
  });

  it("tanpa log → nol semua", () => {
    const r = ringkasLog([], NOW);
    expect(r.streak).toBe(0);
    expect(r.total).toBe(0);
    expect(r.deret).toHaveLength(14);
  });
});
