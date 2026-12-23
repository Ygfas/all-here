import { describe, it, expect } from "vitest";
import { toICS } from "../src/lib/ics.js";
import { wib } from "../src/lib/deadline.js";

const NOW = wib(2026, 12, 23, 20, 57);
const ics = toICS(
  [
    { id: "t1", title: "Tugas, bab 2", due_at: wib(2026, 12, 24) },
    { id: "t2", title: "Tanpa tenggat", due_at: null },
  ],
  NOW,
);

describe("toICS", () => {
  it("header kalender", () => {
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("END:VCALENDAR");
  });

  it("DTSTART UTC dari 23:59 WIB", () => {
    expect(ics).toContain("DTSTART:20261224T165900Z");
  });

  it("SUMMARY di-escape", () => {
    expect(ics).toContain("SUMMARY:Tugas\\, bab 2");
  });

  it("tugas tanpa tenggat dilewati", () => {
    expect(ics).not.toContain("Tanpa tenggat");
  });

  it("UID per tugas", () => {
    expect(ics).toContain("UID:t1@all-three");
  });
});
