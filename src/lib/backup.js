import { CHAPTERS, KINDS, STATUSES, cekUrl } from "./skripsi.js";
import { itemValid } from "./checklist.js";
import { itemOutlineValid } from "./alur.js";
import { rapikanKorpusItem } from "./tautan.js";
import { rapikanKode } from "./koding.js";
import { rapikanNaskah } from "./naskah.js";
import { rapikanPertemuan } from "./pertemuan.js";

const str = (v) => (typeof v === "string" ? v.trim() : "");
const angka = (v) => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};
const idAman = (v) => (typeof v === "string" && /^[0-9a-f]{6,32}$/i.test(v) ? v : null);

const BATAS = { tasks: 500, revisions: 500, quotes: 500, milestones: 500, checklist: 100, notes: 300, outline: 200, admin: 100, documents: 200, korpus: 200, codes: 500, naskah: 10, pertemuan: 200 };

/** Data proyek → objek cadangan JSON (berisi editKey; PDF & CSV lokal tidak ikut). */
export function buatBackup(project, editKey, now = Date.now()) {
  return {
    versi: 1,
    dibuat: now,
    projectId: project.id,
    editKey,
    title: project.title,
    documents: (project.documents ?? [])
      .filter((d) => d.pages === 0)
      .map((d) => ({ id: d.id, title: d.title, kind: d.kind, status: d.status, url: d.url ?? null, createdAt: d.createdAt })),
    tasks: (project.tasks ?? []).map((t) => ({ id: t.id, title: t.title, due_at: t.due_at, done: t.done })),
    revisions: (project.revisions ?? []).map((r) => ({
      id: r.id,
      chapter: r.chapter,
      note: r.note,
      done: r.done,
      createdAt: r.createdAt,
      doneAt: r.doneAt,
    })),
    quotes: (project.quotes ?? []).map((q) => ({
      id: q.id,
      text: q.text,
      author: q.author,
      year: q.year,
      title: q.title,
      source: q.source,
      page: q.page,
      url: q.url,
      chapter: q.chapter ?? "umum",
    })),
    milestones: (project.milestones ?? []).map((m) => ({ id: m.id, title: m.title, due_at: m.due_at, done: m.done })),
    checklist: (project.checklist ?? []).map((c) => ({ kind: c.kind, idx: c.idx, done: c.done })),
    notes: (project.notes ?? []).map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    })),
    outline: (project.outline ?? []).map((o) => ({ id: o.id, chapter: o.chapter, title: o.title, done: o.done })),
    admin: (project.admin ?? []).map((a) => ({ id: a.id, title: a.title, url: a.url ?? null, done: a.done })),
    korpus: (project.korpus ?? []).map((k) => ({
      id: k.id,
      url: k.url,
      source: k.source,
      author: k.author ?? null,
      title: k.title ?? null,
      body: k.body ?? "",
      createdAt: k.createdAt,
    })),
    codes: (project.codes ?? []).map((c) => ({
      id: c.id,
      code: c.code,
      quote: c.quote,
      source: c.source ?? null,
      theme: c.theme ?? null,
      createdAt: c.createdAt,
    })),
    naskah: (project.naskah ?? []).map((n) => ({ chapter: n.chapter, body: n.body ?? "", target: n.target ?? 0, updatedAt: n.updatedAt })),
    pertemuan: (project.pertemuan ?? []).map((p) => ({
      id: p.id,
      dateAt: p.dateAt,
      agenda: p.agenda,
      hasil: p.hasil ?? "",
      tindakLanjut: p.tindakLanjut ?? "",
      createdAt: p.createdAt,
    })),
  };
}

/** Validasi + sanitasi cadangan sebelum dipulihkan. */
export function rapikanBackup(raw) {
  if (!raw || typeof raw !== "object") return { error: "Isi cadangan tidak dikenal." };
  const title = str(raw.title);
  if (title.length < 1 || title.length > 120) return { error: "Nama proyek di cadangan tidak valid." };

  const arr = (name) => {
    const v = raw[name];
    if (v == null) return [];
    if (!Array.isArray(v)) return null;
    if (v.length > BATAS[name]) return null;
    return v;
  };
  const tasksRaw = arr("tasks");
  const revisiRaw = arr("revisions");
  const quotesRaw = arr("quotes");
  const msRaw = arr("milestones");
  const cekRaw = arr("checklist");
  const notesRaw = arr("notes");
  const outlineRaw = arr("outline");
  const adminRaw = arr("admin");
  const docsRaw = arr("documents");
  const korpusRaw = arr("korpus");
  const codesRaw = arr("codes");
  const naskahRaw = arr("naskah");
  const pertemuanRaw = arr("pertemuan");
  if (!tasksRaw || !revisiRaw || !quotesRaw || !msRaw || !cekRaw || !notesRaw || !outlineRaw || !adminRaw || !docsRaw || !korpusRaw || !codesRaw || !naskahRaw || !pertemuanRaw) {
    return { error: "Isi cadangan tidak valid atau terlalu besar." };
  }

  const tasks = [];
  for (const t of tasksRaw) {
    const ttl = str(t?.title);
    if (ttl.length < 1 || ttl.length > 200) continue;
    tasks.push({ id: idAman(t?.id), title: ttl, due_at: angka(t?.due_at), done: t?.done === true });
  }

  const revisions = [];
  for (const r of revisiRaw) {
    const note = str(r?.note);
    if (note.length < 1 || note.length > 500) continue;
    const chapter = typeof r?.chapter === "string" && Object.hasOwn(CHAPTERS, r.chapter) ? r.chapter : "umum";
    revisions.push({
      id: idAman(r?.id),
      chapter,
      note,
      done: r?.done === true,
      createdAt: angka(r?.createdAt) ?? Date.now(),
      doneAt: angka(r?.doneAt),
    });
  }

  const quotes = [];
  for (const q of quotesRaw) {
    const author = str(q?.author);
    const ttl = str(q?.title);
    const year = angka(q?.year);
    const text = str(q?.text);
    if (author.length < 1 || author.length > 120) continue;
    if (ttl.length < 1 || ttl.length > 200) continue;
    if (year == null || year < 1000 || year > 2999) continue;
    if (text.length > 1000) continue;
    const link = cekUrl(q?.url);
    quotes.push({
      id: idAman(q?.id),
      text,
      author,
      year,
      title: ttl,
      source: str(q?.source).slice(0, 200) || null,
      page: str(q?.page).slice(0, 20) || null,
      url: link.ok ? link.url : null,
      chapter: typeof q?.chapter === "string" && Object.hasOwn(CHAPTERS, q.chapter) ? q.chapter : "umum",
    });
  }

  const milestones = [];
  for (const m of msRaw) {
    const ttl = str(m?.title);
    if (ttl.length < 1 || ttl.length > 120) continue;
    milestones.push({ id: idAman(m?.id), title: ttl, due_at: angka(m?.due_at), done: m?.done === true });
  }

  const checklist = [];
  const cekKunci = new Set();
  for (const c of cekRaw) {
    if (!itemValid(c?.kind, c?.idx)) continue;
    const k = `${c.kind}:${c.idx}`;
    if (cekKunci.has(k)) continue;
    cekKunci.add(k);
    checklist.push({ kind: c.kind, idx: c.idx, done: c?.done === true });
  }

  const notes = [];
  for (const n of notesRaw) {
    const ttl = str(n?.title);
    const isi = typeof n?.body === "string" ? n.body : "";
    if (ttl.length < 1 || ttl.length > 120 || isi.length > 20000) continue;
    const now = Date.now();
    notes.push({
      id: idAman(n?.id),
      title: ttl,
      body: isi,
      createdAt: angka(n?.createdAt) ?? now,
      updatedAt: angka(n?.updatedAt) ?? now,
    });
  }

  const outline = [];
  for (const o of outlineRaw) {
    if (!itemOutlineValid(o?.chapter, o?.title)) continue;
    outline.push({ id: idAman(o?.id), chapter: o.chapter, title: str(o.title), done: o?.done === true });
  }

  const admin = [];
  for (const a of adminRaw) {
    const ttl = str(a?.title);
    if (ttl.length < 1 || ttl.length > 120) continue;
    const link = cekUrl(a?.url);
    admin.push({ id: idAman(a?.id), title: ttl, url: link.ok ? link.url : null, done: a?.done === true });
  }

  const documents = [];
  for (const d of docsRaw) {
    const ttl = str(d?.title);
    if (ttl.length < 1 || ttl.length > 120) continue;
    const kind = typeof d?.kind === "string" && Object.hasOwn(KINDS, d.kind) ? d.kind : "lainnya";
    const status = typeof d?.status === "string" && Object.hasOwn(STATUSES, d.status) ? d.status : "draf";
    const link = cekUrl(d?.url);
    documents.push({
      id: idAman(d?.id),
      title: ttl,
      kind,
      status,
      url: link.ok ? link.url : null,
      createdAt: angka(d?.createdAt) ?? Date.now(),
    });
  }

  const korpus = [];
  for (const k of korpusRaw) {
    const item = rapikanKorpusItem(k);
    if (item.error) continue;
    korpus.push({
      id: idAman(k?.id),
      url: item.url,
      source: item.source,
      author: item.author,
      title: item.title,
      body: item.body,
      createdAt: angka(k?.createdAt) ?? Date.now(),
    });
  }

  const codes = [];
  for (const c of codesRaw) {
    const item = rapikanKode(c);
    if (item.error) continue;
    codes.push({ id: idAman(c?.id), ...item, createdAt: angka(c?.createdAt) ?? Date.now() });
  }

  const naskah = [];
  for (const n of naskahRaw) {
    const item = rapikanNaskah(n);
    if (item.error) continue;
    if (naskah.some((x) => x.chapter === item.chapter)) continue;
    naskah.push({ ...item, updatedAt: angka(n?.updatedAt) ?? Date.now() });
  }

  const pertemuan = [];
  for (const x of pertemuanRaw) {
    const item = rapikanPertemuan(x);
    if (item.error) continue;
    pertemuan.push({ id: idAman(x?.id), ...item, createdAt: angka(x?.createdAt) ?? Date.now() });
  }

  return {
    data: { title, documents, tasks, revisions, quotes, milestones, checklist, notes, outline, admin, korpus, codes, naskah, pertemuan },
  };
}
