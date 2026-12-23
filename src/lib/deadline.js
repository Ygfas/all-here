export const WIB_OFFSET_MS = 7 * 3600 * 1000;
/** Epoch ms untuk tanggal/jam WIB (UTC+7). Default 23:59. */
export const wib = (y, m, d, h = 23, min = 59) => Date.UTC(y, m - 1, d, h, min) - WIB_OFFSET_MS;

const DAY_MS = 86400000;
const MONTHS = {
  januari: 1, jan: 1, februari: 2, feb: 2, maret: 3, mar: 3, april: 4, apr: 4, mei: 5,
  juni: 6, jun: 6, juli: 7, jul: 7, agustus: 8, agu: 8, agt: 8, ags: 8,
  september: 9, sep: 9, sept: 9, oktober: 10, okt: 10, november: 11, nov: 11, desember: 12, des: 12,
};
const DAYS = { minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6 };

const TIME_RE = /(?:jam|pukul)\s*(\d{1,2})(?:[.:](\d{2}))?|\b(\d{1,2})[.:](\d{2})\b/i;
const HARI_LAGI_RE = /\b(\d{1,3})\s*hari\s+lagi\b/i;
const MINGGU_DEPAN_RE = /\bminggu depan\b/i;
const HARI_INI_RE = /\bhari ini\b/i;
const BESOK_RE = /\bbesok\b/i;
const LUSA_RE = /\blusa\b/i;
const DMY_RE = /\b(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?\b/;
const DMONTH_RE =
  /\b(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|jan|feb|mar|apr|jun|jul|agu|agt|ags|sep|sept|okt|nov|des)\b\.?(?:\s+(\d{4}))?/i;
const DAYNAME_RE = /\b(senin|selasa|rabu|kamis|jumat|sabtu|minggu)(?:\s+depan)?\b/i;

function wibParts(now) {
  const d = new Date(now + WIB_OFFSET_MS);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() };
}

function addDays(parts, n) {
  const d = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + n));
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}

/**
 * Teks bebas → [{title, due_at|null}]. Tanggal relatif ("besok", "3 hari lagi"),
 * nama hari, dd/mm[/yyyy], "5 Januari [2027]", dan jam ("jam 10.00") dikenali.
 */
export function parseDeadlines(text, now = Date.now()) {
  const base = wibParts(now);
  const out = [];

  for (const rawLine of String(text ?? "").split(/\r?\n/)) {
    const line = rawLine.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim();
    if (!line) continue;

    let h = 23;
    let min = 59;
    const tm = line.match(TIME_RE);
    if (tm) {
      const hh = Number(tm[1] ?? tm[3]);
      const mm = Number(tm[2] ?? tm[4] ?? 0);
      if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
        h = hh;
        min = mm;
      }
    }

    const lower = line.toLowerCase();
    let date = null;
    let noYear = false;
    let m;

    if ((m = lower.match(HARI_LAGI_RE))) date = addDays(base, Number(m[1]));
    else if (MINGGU_DEPAN_RE.test(lower)) date = addDays(base, 7);
    else if (HARI_INI_RE.test(lower)) date = { y: base.y, m: base.m, d: base.d };
    else if (BESOK_RE.test(lower)) date = addDays(base, 1);
    else if (LUSA_RE.test(lower)) date = addDays(base, 2);
    else if ((m = line.match(DMY_RE))) {
      const dd = Number(m[1]);
      const mm = Number(m[2]);
      let yy = m[3] ? Number(m[3]) : base.y;
      if (yy < 100) yy += 2000;
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
        date = { y: yy, m: mm, d: dd };
        noYear = !m[3];
      }
    }
    if (!date && (m = lower.match(DMONTH_RE))) {
      const dd = Number(m[1]);
      const mm = MONTHS[m[2]];
      if (dd >= 1 && dd <= 31) {
        date = { y: m[3] ? Number(m[3]) : base.y, m: mm, d: dd };
        noYear = !m[3];
      }
    }
    if (!date && (m = lower.match(DAYNAME_RE))) {
      const target = DAYS[m[1]];
      let delta = (target - base.dow + 7) % 7;
      if (delta === 0) delta = 7;
      date = addDays(base, delta);
    }

    let due = null;
    if (date) {
      due = wib(date.y, date.m, date.d, h, min);
      if (noYear && due < now) due = wib(date.y + 1, date.m, date.d, h, min);
    }

    let title = line;
    for (const re of [
      TIME_RE,
      HARI_LAGI_RE,
      MINGGU_DEPAN_RE,
      HARI_INI_RE,
      BESOK_RE,
      LUSA_RE,
      DMY_RE,
      DMONTH_RE,
      DAYNAME_RE,
    ]) {
      title = title.replace(re, " ");
    }
    title = title
      .replace(/\s+/g, " ")
      .replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, "")
      .trim()
      .slice(0, 100);

    out.push({ title: title || line.slice(0, 100), due_at: due });
  }

  return out;
}
