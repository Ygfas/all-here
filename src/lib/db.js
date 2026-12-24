import { neon } from "@neondatabase/serverless";
import { hashToken } from "./ids.js";

let _sql = null;

export function db() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diisi di .env");
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
}

const num = (v) => (v == null ? null : Number(v));

export async function createProject({ id, title, editKey }) {
  await db()`insert into at_projects (id, title, edit_key, created_at) values (${id}, ${title}, ${editKey}, ${Date.now()})`;
}

export async function projectExists(id) {
  const [row] = await db()`select 1 as x from at_projects where id = ${id}`;
  return Boolean(row);
}

export async function getEditKey(projectId) {
  const [row] = await db()`select edit_key from at_projects where id = ${projectId}`;
  return row?.edit_key ?? null;
}

export async function updateProjectTitle(id, title) {
  await db()`update at_projects set title = ${title} where id = ${id}`;
}

export async function deleteProject(id) {
  await db()`delete from at_projects where id = ${id}`;
}

export async function getProject(id) {
  const [p] = await db()`select id, title, created_at from at_projects where id = ${id}`;
  if (!p) return null;
  const docs = await db()`
    select d.id, d.title, d.pages, d.created_at, d.kind, d.status, d.url,
           (select count(*)::int from at_chunks c where c.document_id = d.id) as chunks
    from at_documents d where d.project_id = ${id} order by d.created_at`;
  const tasks = await db()`
    select id, title, due_at, done from at_tasks where project_id = ${id}
    order by (due_at is null), due_at, created_at`;
  const revisions = await db()`
    select id, chapter, note, done, created_at, done_at, verified, verified_by, verified_at from at_revisions where project_id = ${id}
    order by done,
      case chapter when 'bab1' then 1 when 'bab2' then 2 when 'bab3' then 3 when 'bab4' then 4 when 'bab5' then 5 else 6 end,
      created_at`;
  const quotes = await db()`
    select id, text, author, year, title, source, page, url, chapter from at_quotes where project_id = ${id}
    order by created_at`;
  const korpus = await db()`
    select id, url, source, author, title, body, created_at from at_korpus where project_id = ${id}
    order by created_at desc, id`;
  const codes = await db()`
    select id, code, quote, source, theme, created_at from at_codes where project_id = ${id}
    order by created_at, id`;
  const naskah = await db()`
    select chapter, body, target, updated_at from at_naskah where project_id = ${id}`;
  const pertemuan = await db()`
    select id, date_at, agenda, hasil, tindak_lanjut, created_at from at_pertemuan where project_id = ${id}
    order by date_at desc, id desc`;
  const milestones = await db()`
    select id, title, due_at, done, done_at from at_milestones where project_id = ${id}
    order by (due_at is null), due_at, created_at`;
  const checklist = await db()`
    select kind, idx, done from at_checklist where project_id = ${id} order by kind, idx`;
  const logs = await db()`
    select day, words, minutes from at_logs where project_id = ${id} order by day`;
  const notes = await db()`
    select id, title, body, created_at, updated_at from at_notes where project_id = ${id}
    order by updated_at desc, created_at desc`;
  const outline = await db()`
    select id, chapter, title, done from at_outline where project_id = ${id} order by created_at, id`;
  const admin = await db()`
    select id, title, url, done from at_admin where project_id = ${id} order by created_at, id`;
  const comments = await db()`
    select id, target, author_role, author_name, body, resolved, created_at, resolved_at
    from at_comments where project_id = ${id} order by created_at`;
  const activity = await db()`
    select id, actor_role, actor_name, aksi, created_at from at_activity
    where project_id = ${id} order by created_at desc limit 30`;
  const snapshots = await db()`
    select id, label, ringkas, created_at from at_snapshots where project_id = ${id}
    order by created_at desc limit 30`;
  return {
    id: p.id,
    title: p.title,
    createdAt: Number(p.created_at),
    documents: docs.map((d) => ({
      id: d.id,
      title: d.title,
      pages: d.pages,
      chunks: d.chunks,
      kind: d.kind,
      status: d.status,
      url: d.url ?? null,
      createdAt: Number(d.created_at),
    })),
    tasks: tasks.map((t) => ({ id: t.id, title: t.title, due_at: num(t.due_at), done: t.done })),
    revisions: revisions.map((r) => ({
      id: r.id,
      chapter: r.chapter,
      note: r.note,
      done: r.done,
      createdAt: Number(r.created_at),
      doneAt: num(r.done_at),
      verified: r.verified === true,
      verifiedBy: r.verified_by ?? null,
      verifiedAt: num(r.verified_at),
    })),
    quotes: quotes.map((q) => ({
      id: q.id,
      text: q.text,
      author: q.author,
      year: q.year,
      title: q.title,
      source: q.source ?? null,
      page: q.page ?? null,
      url: q.url ?? null,
      chapter: q.chapter ?? "umum",
    })),
    korpus: korpus.map((k) => ({
      id: k.id,
      url: k.url,
      source: k.source,
      author: k.author ?? null,
      title: k.title ?? null,
      body: k.body ?? "",
      createdAt: Number(k.created_at),
    })),
    codes: codes.map((c) => ({
      id: c.id,
      code: c.code,
      quote: c.quote,
      source: c.source ?? null,
      theme: c.theme ?? null,
      createdAt: Number(c.created_at),
    })),
    naskah: naskah.map((n) => ({
      chapter: n.chapter,
      body: n.body ?? "",
      target: n.target ?? 0,
      updatedAt: Number(n.updated_at),
    })),
    pertemuan: pertemuan.map((x) => ({
      id: x.id,
      dateAt: Number(x.date_at),
      agenda: x.agenda,
      hasil: x.hasil ?? "",
      tindakLanjut: x.tindak_lanjut ?? "",
      createdAt: Number(x.created_at),
    })),
    milestones: milestones.map((m) => ({
      id: m.id,
      title: m.title,
      due_at: num(m.due_at),
      done: m.done,
      doneAt: num(m.done_at),
    })),
    checklist: checklist.map((c) => ({ kind: c.kind, idx: c.idx, done: c.done })),
    logs: logs.map((l) => ({ day: l.day, words: l.words, minutes: l.minutes })),
    notes: notes.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      createdAt: Number(n.created_at),
      updatedAt: Number(n.updated_at),
    })),
    outline: outline.map((o) => ({ id: o.id, chapter: o.chapter, title: o.title, done: o.done })),
    admin: admin.map((a) => ({ id: a.id, title: a.title, url: a.url ?? null, done: a.done })),
    comments: comments.map((c) => ({
      id: c.id,
      target: c.target,
      authorRole: c.author_role,
      authorName: c.author_name ?? "",
      body: c.body,
      resolved: c.resolved,
      createdAt: Number(c.created_at),
      resolvedAt: num(c.resolved_at),
    })),
    activity: activity.map((a) => ({
      id: a.id,
      actorRole: a.actor_role,
      actorName: a.actor_name ?? "",
      aksi: a.aksi,
      createdAt: Number(a.created_at),
    })),
    snapshots: snapshots.map((s) => ({
      id: s.id,
      label: s.label ?? "",
      ringkas: s.ringkas ?? {},
      createdAt: Number(s.created_at),
    })),
  };
}

export async function addDocument({ id, projectId, title, pages, kind = "lainnya", status = "draf", url = null }) {
  await db()`insert into at_documents (id, project_id, title, pages, kind, status, url, created_at)
    values (${id}, ${projectId}, ${title}, ${pages}, ${kind}, ${status}, ${url}, ${Date.now()})`;
}

export async function getDocument(id) {
  const [row] = await db()`select id, project_id, kind, status, url from at_documents where id = ${id}`;
  return row ?? null;
}

export async function updateDocument(id, { kind, status, url }) {
  await db()`update at_documents set kind = ${kind}, status = ${status}, url = ${url} where id = ${id}`;
}

/** rows: [{id, project_id, document_id, page, text, embedding}] — satu statement via jsonb. */
export async function insertChunks(rows) {
  if (!rows.length) return;
  await db()`insert into at_chunks (id, project_id, document_id, page, text, embedding)
    select * from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
    as x(id text, project_id text, document_id text, page int, text text, embedding jsonb)`;
}

export async function deleteDocument(id) {
  await db()`delete from at_documents where id = ${id}`;
}

export async function getProjectChunks(projectId) {
  const rows = await db()`
    select c.id, c.document_id, c.page, c.text, c.embedding, d.title
    from at_chunks c join at_documents d on d.id = c.document_id
    where c.project_id = ${projectId}`;
  return rows.map((r) => ({
    id: r.id,
    documentId: r.document_id,
    title: r.title,
    page: r.page,
    text: r.text,
    embedding: r.embedding,
  }));
}

/** Teks chunk saja (tanpa embedding) untuk latihan sidang. */
export async function getProjectChunkTexts(projectId) {
  return db()`
    select c.document_id, c.page, c.text, d.title
    from at_chunks c join at_documents d on d.id = c.document_id
    where c.project_id = ${projectId}
    order by d.created_at, c.page`;
}

/** tasks: [{id, title, due_at|null}] */
export async function addTasks(projectId, tasks) {
  if (!tasks.length) return;
  const sql = db();
  const now = Date.now();
  await sql.transaction(
    tasks.map(
      (t) =>
        sql`insert into at_tasks (id, project_id, title, due_at, done, created_at)
            values (${t.id}, ${projectId}, ${t.title}, ${t.due_at}, false, ${now})`,
    ),
  );
}

export async function getTaskProject(id) {
  const [row] = await db()`select project_id from at_tasks where id = ${id}`;
  return row?.project_id ?? null;
}

export async function updateTaskDone(id, done) {
  await db()`update at_tasks set done = ${done} where id = ${id}`;
}

export async function deleteTask(id) {
  await db()`delete from at_tasks where id = ${id}`;
}

/** revisions: [{id, chapter, note}] */
export async function addRevisions(projectId, revisions) {
  if (!revisions.length) return;
  const sql = db();
  const now = Date.now();
  await sql.transaction(
    revisions.map(
      (r) =>
        sql`insert into at_revisions (id, project_id, chapter, note, done, created_at)
            values (${r.id}, ${projectId}, ${r.chapter}, ${r.note}, false, ${now})`,
    ),
  );
}

export async function getRevisionProject(id) {
  const [row] = await db()`select project_id from at_revisions where id = ${id}`;
  return row?.project_id ?? null;
}

export async function updateRevisionDone(id, done) {
  await db()`update at_revisions set done = ${done}, done_at = ${done ? Date.now() : null} where id = ${id}`;
}

export async function deleteRevision(id) {
  await db()`delete from at_revisions where id = ${id}`;
}

export async function addQuote(projectId, q) {
  await db()`insert into at_quotes (id, project_id, text, author, year, title, source, page, url, chapter, created_at)
    values (${q.id}, ${projectId}, ${q.text}, ${q.author}, ${q.year}, ${q.title}, ${q.source}, ${q.page}, ${q.url}, ${q.chapter ?? "umum"}, ${Date.now()})`;
}

export async function getQuoteProject(id) {
  const [row] = await db()`select project_id from at_quotes where id = ${id}`;
  return row?.project_id ?? null;
}

export async function updateQuoteChapter(id, chapter) {
  await db()`update at_quotes set chapter = ${chapter} where id = ${id}`;
}

export async function deleteQuote(id) {
  await db()`delete from at_quotes where id = ${id}`;
}

export async function countKorpus(projectId) {
  const [row] = await db()`select count(*)::int as n from at_korpus where project_id = ${projectId}`;
  return Number(row?.n ?? 0);
}

/** items: [{id, url, source, author, title, body}] */
export async function addKorpus(projectId, items) {
  if (!items.length) return;
  const now = Date.now();
  const rows = items.map((it, i) => ({
    id: it.id,
    url: it.url,
    source: it.source,
    author: it.author ?? null,
    title: it.title ?? null,
    body: it.body ?? "",
    created_at: now + i,
  }));
  await db()`insert into at_korpus (id, project_id, url, source, author, title, body, created_at)
    select x.id, ${projectId}, x.url, x.source, x.author, x.title, x.body, x.created_at
    from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as x(id text, url text, source text, author text, title text, body text, created_at bigint)`;
}

export async function getKorpusItem(id) {
  const [row] = await db()`select id, project_id, url, source, author, title, body from at_korpus where id = ${id}`;
  if (!row) return null;
  return {
    id: row.id,
    projectId: row.project_id,
    url: row.url,
    source: row.source,
    author: row.author ?? null,
    title: row.title ?? null,
    body: row.body ?? "",
  };
}

export async function updateKorpus(id, { author, title, body }) {
  await db()`update at_korpus set author = ${author}, title = ${title}, body = ${body} where id = ${id}`;
}

export async function deleteKorpus(id) {
  await db()`delete from at_korpus where id = ${id}`;
}

/** Koding kualitatif: items [{id, code, quote, source, theme}] */
export async function addCodes(projectId, items) {
  if (!items.length) return;
  const now = Date.now();
  const rows = items.map((it, i) => ({
    id: it.id,
    code: it.code,
    quote: it.quote,
    source: it.source ?? null,
    theme: it.theme ?? null,
    created_at: now + i,
  }));
  await db()`insert into at_codes (id, project_id, code, quote, source, theme, created_at)
    select x.id, ${projectId}, x.code, x.quote, x.source, x.theme, x.created_at
    from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as x(id text, code text, quote text, source text, theme text, created_at bigint)`;
}

export async function getCodeItem(id) {
  const [row] = await db()`select id, project_id from at_codes where id = ${id}`;
  return row ? { id: row.id, projectId: row.project_id } : null;
}

export async function updateCodeItem(id, { code, quote, source, theme }) {
  await db()`update at_codes set code = ${code}, quote = ${quote}, source = ${source}, theme = ${theme} where id = ${id}`;
}

export async function deleteCodeItem(id) {
  await db()`delete from at_codes where id = ${id}`;
}

export async function upsertNaskah(projectId, { chapter, body, target }) {
  await db()`insert into at_naskah (project_id, chapter, body, target, updated_at)
    values (${projectId}, ${chapter}, ${body}, ${target}, ${Date.now()})
    on conflict (project_id, chapter) do update set body = ${body}, target = ${target}, updated_at = ${Date.now()}`;
}

export async function addPertemuan(projectId, p) {
  await db()`insert into at_pertemuan (id, project_id, date_at, agenda, hasil, tindak_lanjut, created_at)
    values (${p.id}, ${projectId}, ${p.dateAt}, ${p.agenda}, ${p.hasil ?? ""}, ${p.tindakLanjut ?? null}, ${Date.now()})`;
}

export async function getPertemuanItem(id) {
  const [row] = await db()`select id, project_id from at_pertemuan where id = ${id}`;
  return row ? { id: row.id, projectId: row.project_id } : null;
}

export async function updatePertemuan(id, p) {
  await db()`update at_pertemuan set date_at = ${p.dateAt}, agenda = ${p.agenda}, hasil = ${p.hasil}, tindak_lanjut = ${p.tindakLanjut} where id = ${id}`;
}

export async function deletePertemuan(id) {
  await db()`delete from at_pertemuan where id = ${id}`;
}

/** items: [{id, title, due_at|null}] */
export async function addMilestones(projectId, items) {
  if (!items.length) return;
  const sql = db();
  const now = Date.now();
  await sql.transaction(
    items.map(
      (m) =>
        sql`insert into at_milestones (id, project_id, title, due_at, done, created_at)
            values (${m.id}, ${projectId}, ${m.title}, ${m.due_at}, false, ${now})`,
    ),
  );
}

export async function getMilestoneProject(id) {
  const [row] = await db()`select project_id from at_milestones where id = ${id}`;
  return row?.project_id ?? null;
}

export async function updateMilestoneDone(id, done) {
  await db()`update at_milestones set done = ${done}, done_at = ${done ? Date.now() : null} where id = ${id}`;
}

export async function deleteMilestone(id) {
  await db()`delete from at_milestones where id = ${id}`;
}

export async function setChecklistItem(projectId, kind, idx, done) {
  await db()`insert into at_checklist (project_id, kind, idx, done, done_at)
    values (${projectId}, ${kind}, ${idx}, ${done}, ${done ? Date.now() : null})
    on conflict (project_id, kind, idx) do update set done = excluded.done, done_at = excluded.done_at`;
}

export async function upsertLog(projectId, day, words, minutes) {
  await db()`insert into at_logs (project_id, day, words, minutes)
    values (${projectId}, ${day}, ${words}, ${minutes})
    on conflict (project_id, day) do update set words = excluded.words, minutes = excluded.minutes`;
}

export async function addNote(projectId, { id, title, body }) {
  const now = Date.now();
  await db()`insert into at_notes (id, project_id, title, body, created_at, updated_at)
    values (${id}, ${projectId}, ${title}, ${body}, ${now}, ${now})`;
}

export async function getNote(id) {
  const [row] = await db()`select id, project_id, title, body from at_notes where id = ${id}`;
  return row ?? null;
}

export async function updateNote(id, { title, body }) {
  await db()`update at_notes set title = ${title}, body = ${body}, updated_at = ${Date.now()} where id = ${id}`;
}

export async function deleteNote(id) {
  await db()`delete from at_notes where id = ${id}`;
}

/** Rencana subbab bab: items [{id, chapter, title}] (bulk satu statement). */
export async function addOutlineItems(projectId, items) {
  if (!items.length) return;
  const now = Date.now();
  const rows = items.map((it, i) => ({
    id: it.id,
    chapter: it.chapter,
    title: it.title,
    done: it.done === true,
    created_at: now + i,
  }));
  await db()`insert into at_outline (id, project_id, chapter, title, done, created_at)
    select x.id, ${projectId}, x.chapter, x.title, x.done, x.created_at
    from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as x(id text, chapter text, title text, done boolean, created_at bigint)`;
}

export async function addOutlineItem(projectId, { id, chapter, title }) {
  await db()`insert into at_outline (id, project_id, chapter, title, done, created_at)
    values (${id}, ${projectId}, ${chapter}, ${title}, false, ${Date.now()})`;
}

export async function getOutlineItem(id) {
  const [row] = await db()`select id, project_id, done from at_outline where id = ${id}`;
  return row ?? null;
}

export async function setOutlineDone(id, done) {
  await db()`update at_outline set done = ${done} where id = ${id}`;
}

export async function deleteOutlineItem(id) {
  await db()`delete from at_outline where id = ${id}`;
}

/** Kelengkapan sidang: items [{id, title, url|null}] (bulk satu statement). */
export async function addAdminItems(projectId, items) {
  if (!items.length) return;
  const now = Date.now();
  const rows = items.map((it, i) => ({
    id: it.id,
    title: it.title,
    url: it.url ?? null,
    done: it.done === true,
    created_at: now + i,
  }));
  await db()`insert into at_admin (id, project_id, title, url, done, created_at)
    select x.id, ${projectId}, x.title, x.url, x.done, x.created_at
    from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as x(id text, title text, url text, done boolean, created_at bigint)`;
}

export async function addAdminItem(projectId, { id, title, url = null }) {
  await db()`insert into at_admin (id, project_id, title, url, done, created_at)
    values (${id}, ${projectId}, ${title}, ${url}, false, ${Date.now()})`;
}

export async function getAdminItem(id) {
  const [row] = await db()`select id, project_id, done from at_admin where id = ${id}`;
  return row ?? null;
}

export async function setAdminDone(id, done) {
  await db()`update at_admin set done = ${done} where id = ${id}`;
}

export async function deleteAdminItem(id) {
  await db()`delete from at_admin where id = ${id}`;
}

/** Akses kolaborasi (token disimpan sebagai hash SHA-256). */
export async function addShare(projectId, { token, role, label, expiresAt = null }) {
  await db()`insert into at_shares (token, project_id, role, label, revoked, created_at, expires_at)
    values (${token}, ${projectId}, ${role}, ${label}, false, ${Date.now()}, ${expiresAt})`;
}

const mapShare = (row) => ({
  token: row.token,
  projectId: row.project_id,
  role: row.role,
  label: row.label ?? "",
  revoked: row.revoked,
  expiresAt: num(row.expires_at),
  createdAt: row.created_at != null ? Number(row.created_at) : null,
});

export async function getShare(projectId, tokenHash) {
  const [row] = await db()`
    select token, project_id, role, label, revoked, expires_at from at_shares
    where token = ${tokenHash} and project_id = ${projectId}`;
  return row ? mapShare(row) : null;
}

export async function getShareById(tokenHash) {
  const [row] = await db()`
    select token, project_id, role, label, revoked, created_at, expires_at from at_shares where token = ${tokenHash}`;
  return row ? mapShare(row) : null;
}

/** Untuk route khusus pemilik: terima token mentah atau hash token yang sudah tersimpan. */
export async function getShareByIdEither(rawOrHash) {
  const [row] = await db()`
    select token, project_id, role, label, revoked, created_at, expires_at from at_shares
    where token = ${hashToken(rawOrHash)} or token = ${rawOrHash}`;
  return row ? mapShare(row) : null;
}

export async function listShares(projectId) {
  const rows = await db()`
    select token, role, label, revoked, created_at, expires_at from at_shares
    where project_id = ${projectId} order by created_at desc`;
  return rows.map(mapShare);
}

export async function setShareRevoked(token, revoked) {
  await db()`update at_shares set revoked = ${revoked} where token = ${token}`;
}

export async function deleteShare(token) {
  await db()`delete from at_shares where token = ${token}`;
}

export async function addComment(projectId, { id, target, authorRole, authorName, body }) {
  await db()`insert into at_comments (id, project_id, target, author_role, author_name, body, resolved, created_at)
    values (${id}, ${projectId}, ${target}, ${authorRole}, ${authorName}, ${body}, false, ${Date.now()})`;
}

export async function getComment(id) {
  const [row] = await db()`select id, project_id from at_comments where id = ${id}`;
  return row ?? null;
}

export async function setCommentResolved(id, resolved) {
  await db()`update at_comments set resolved = ${resolved}, resolved_at = ${resolved ? Date.now() : null} where id = ${id}`;
}

export async function deleteComment(id) {
  await db()`delete from at_comments where id = ${id}`;
}

export async function addActivity(projectId, { id, role, name, aksi }) {
  await db()`insert into at_activity (id, project_id, actor_role, actor_name, aksi, created_at)
    values (${id}, ${projectId}, ${role}, ${name ?? ""}, ${aksi}, ${Date.now()})`;
}

export async function setRevisionVerified(id, verified, oleh) {
  await db()`update at_revisions set verified = ${verified}, verified_by = ${oleh}, verified_at = ${verified ? Date.now() : null}
    where id = ${id}`;
}

export async function addSnapshot(projectId, { id, label, ringkas, data }) {
  await db()`insert into at_snapshots (id, project_id, label, ringkas, data, created_at)
    values (${id}, ${projectId}, ${label}, ${JSON.stringify(ringkas)}, ${JSON.stringify(data)}, ${Date.now()})`;
}

export async function getSnapshot(id) {
  const [row] = await db()`select id, project_id, label, data, created_at from at_snapshots where id = ${id}`;
  return row ? { id: row.id, projectId: row.project_id, label: row.label, data: row.data, createdAt: Number(row.created_at) } : null;
}

export async function deleteSnapshot(id) {
  await db()`delete from at_snapshots where id = ${id}`;
}

export async function listSnapshots(projectId) {
  const rows = await db()`
    select id, label, ringkas, created_at from at_snapshots where project_id = ${projectId}
    order by created_at desc, id desc limit 30`;
  return rows.map((s) => ({ id: s.id, label: s.label ?? "", ringkas: s.ringkas ?? {}, createdAt: Number(s.created_at) }));
}

/** Sisakan `maks` versi terbaru per proyek. */
export async function pruneSnapshots(projectId, maks = 20) {
  await db()`delete from at_snapshots where project_id = ${projectId} and id not in (
    select id from at_snapshots where project_id = ${projectId} order by created_at desc, id desc limit ${maks}
  )`;
}

/** Ganti isi proyek (judul, tugas, revisi, kutipan, milestone, checklist, berkas tautan) dengan data cadangan. PDF & chunk tidak disentuh. */
export async function restoreProject(projectId, data) {
  const sql = db();
  const now = Date.now();
  const korpus = data.korpus ?? [];
  const codes = data.codes ?? [];
  const naskah = data.naskah ?? [];
  const pertemuan = data.pertemuan ?? [];
  const q = [
    sql`update at_projects set title = ${data.title} where id = ${projectId}`,
    sql`delete from at_tasks where project_id = ${projectId}`,
    sql`delete from at_revisions where project_id = ${projectId}`,
    sql`delete from at_quotes where project_id = ${projectId}`,
    sql`delete from at_korpus where project_id = ${projectId}`,
    sql`delete from at_codes where project_id = ${projectId}`,
    sql`delete from at_naskah where project_id = ${projectId}`,
    sql`delete from at_pertemuan where project_id = ${projectId}`,
    sql`delete from at_milestones where project_id = ${projectId}`,
    sql`delete from at_checklist where project_id = ${projectId}`,
    sql`delete from at_notes where project_id = ${projectId}`,
    sql`delete from at_outline where project_id = ${projectId}`,
    sql`delete from at_admin where project_id = ${projectId}`,
    sql`delete from at_documents where project_id = ${projectId} and pages = 0`,
  ];
  if (data.tasks.length) {
    const rows = data.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      due_at: t.due_at,
      done: t.done,
      created_at: now,
    }));
    q.push(sql`insert into at_tasks (id, project_id, title, due_at, done, created_at)
      select x.id, ${projectId}, x.title, x.due_at, x.done, x.created_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, title text, due_at bigint, done boolean, created_at bigint)`);
  }
  if (data.revisions.length) {
    const rows = data.revisions.map((r) => ({
      id: r.id,
      chapter: r.chapter,
      note: r.note,
      done: r.done,
      created_at: r.createdAt,
      done_at: r.doneAt,
    }));
    q.push(sql`insert into at_revisions (id, project_id, chapter, note, done, created_at, done_at)
      select x.id, ${projectId}, x.chapter, x.note, x.done, x.created_at, x.done_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, chapter text, note text, done boolean, created_at bigint, done_at bigint)`);
  }
  if (data.quotes.length) {
    const rows = data.quotes.map((x) => ({
      id: x.id,
      text: x.text,
      author: x.author,
      year: x.year,
      title: x.title,
      source: x.source,
      page: x.page,
      url: x.url,
      chapter: x.chapter ?? "umum",
      created_at: now,
    }));
    q.push(sql`insert into at_quotes (id, project_id, text, author, year, title, source, page, url, chapter, created_at)
      select x.id, ${projectId}, x.text, x.author, x.year, x.title, x.source, x.page, x.url, x.chapter, x.created_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, text text, author text, year integer, title text, source text, page text, url text, chapter text, created_at bigint)`);
  }
  if (data.milestones.length) {
    const rows = data.milestones.map((m) => ({
      id: m.id,
      title: m.title,
      due_at: m.due_at,
      done: m.done,
      created_at: now,
      done_at: m.done ? now : null,
    }));
    q.push(sql`insert into at_milestones (id, project_id, title, due_at, done, created_at, done_at)
      select x.id, ${projectId}, x.title, x.due_at, x.done, x.created_at, x.done_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, title text, due_at bigint, done boolean, created_at bigint, done_at bigint)`);
  }
  if (data.checklist.length) {
    const rows = data.checklist.map((c) => ({
      kind: c.kind,
      idx: c.idx,
      done: c.done,
      done_at: c.done ? now : null,
    }));
    q.push(sql`insert into at_checklist (project_id, kind, idx, done, done_at)
      select ${projectId}, x.kind, x.idx, x.done, x.done_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(kind text, idx integer, done boolean, done_at bigint)`);
  }
  if (data.documents.length) {
    const rows = data.documents.map((d) => ({
      id: d.id,
      title: d.title,
      kind: d.kind,
      status: d.status,
      url: d.url,
      created_at: d.createdAt,
    }));
    q.push(sql`insert into at_documents (id, project_id, title, pages, kind, status, url, created_at)
      select x.id, ${projectId}, x.title, 0, x.kind, x.status, x.url, x.created_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, title text, kind text, status text, url text, created_at bigint)`);
  }
  if (data.notes.length) {
    const rows = data.notes.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      created_at: now,
      updated_at: now,
    }));
    q.push(sql`insert into at_notes (id, project_id, title, body, created_at, updated_at)
      select x.id, ${projectId}, x.title, x.body, x.created_at, x.updated_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, title text, body text, created_at bigint, updated_at bigint)`);
  }
  if (data.outline.length) {
    const rows = data.outline.map((o, i) => ({
      id: o.id,
      chapter: o.chapter,
      title: o.title,
      done: o.done,
      created_at: now + i,
    }));
    q.push(sql`insert into at_outline (id, project_id, chapter, title, done, created_at)
      select x.id, ${projectId}, x.chapter, x.title, x.done, x.created_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, chapter text, title text, done boolean, created_at bigint)`);
  }
  if (data.admin.length) {
    const rows = data.admin.map((a, i) => ({
      id: a.id,
      title: a.title,
      url: a.url,
      done: a.done,
      created_at: now + i,
    }));
    q.push(sql`insert into at_admin (id, project_id, title, url, done, created_at)
      select x.id, ${projectId}, x.title, x.url, x.done, x.created_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, title text, url text, done boolean, created_at bigint)`);
  }
  if (korpus.length) {
    const rows = korpus.map((k, i) => ({
      id: k.id,
      url: k.url,
      source: k.source,
      author: k.author ?? null,
      title: k.title ?? null,
      body: k.body ?? "",
      created_at: now + i,
    }));
    q.push(sql`insert into at_korpus (id, project_id, url, source, author, title, body, created_at)
      select x.id, ${projectId}, x.url, x.source, x.author, x.title, x.body, x.created_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, url text, source text, author text, title text, body text, created_at bigint)`);
  }
  if (codes.length) {
    const rows = codes.map((c, i) => ({
      id: c.id,
      code: c.code,
      quote: c.quote,
      source: c.source ?? null,
      theme: c.theme ?? null,
      created_at: now + i,
    }));
    q.push(sql`insert into at_codes (id, project_id, code, quote, source, theme, created_at)
      select x.id, ${projectId}, x.code, x.quote, x.source, x.theme, x.created_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, code text, quote text, source text, theme text, created_at bigint)`);
  }
  if (naskah.length) {
    const rows = naskah.map((n) => ({
      chapter: n.chapter,
      body: n.body ?? "",
      target: n.target ?? 0,
      updated_at: n.updatedAt ?? now,
    }));
    q.push(sql`insert into at_naskah (project_id, chapter, body, target, updated_at)
      select ${projectId}, x.chapter, x.body, x.target, x.updated_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(chapter text, body text, target integer, updated_at bigint)`);
  }
  if (pertemuan.length) {
    const rows = pertemuan.map((p, i) => ({
      id: p.id,
      date_at: p.dateAt,
      agenda: p.agenda,
      hasil: p.hasil ?? "",
      tindak_lanjut: p.tindakLanjut ?? null,
      created_at: now + i,
    }));
    q.push(sql`insert into at_pertemuan (id, project_id, date_at, agenda, hasil, tindak_lanjut, created_at)
      select x.id, ${projectId}, x.date_at, x.agenda, x.hasil, x.tindak_lanjut, x.created_at
      from jsonb_to_recordset(${JSON.stringify(rows)}) as x(id text, date_at bigint, agenda text, hasil text, tindak_lanjut text, created_at bigint)`);
  }
  await sql.transaction(q);
  return {
    tasks: data.tasks.length,
    revisions: data.revisions.length,
    quotes: data.quotes.length,
    milestones: data.milestones.length,
    checklist: data.checklist.length,
    notes: data.notes.length,
    outline: data.outline.length,
    admin: data.admin.length,
    documents: data.documents.length,
    korpus: korpus.length,
    codes: codes.length,
    naskah: naskah.length,
    pertemuan: pertemuan.length,
  };
}
