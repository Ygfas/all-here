const esc = (s) =>
  String(s ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\r?\n/g, "\\n");

const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

/** tasks: [{id, title, due_at|null}] → string VCALENDAR. Tugas tanpa tenggat dilewati. */
export function toICS(tasks, now = Date.now()) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//All Three//ID//EN", "CALSCALE:GREGORIAN"];
  const stampNow = stamp(now);
  for (const t of tasks) {
    if (t.due_at == null) continue;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${t.id}@all-three`,
      `DTSTAMP:${stampNow}`,
      `DTSTART:${stamp(t.due_at)}`,
      `SUMMARY:${esc(t.title)}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}
