import { neon } from "@neondatabase/serverless";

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

export async function getProject(id) {
  const [p] = await db()`select id, title, created_at from at_projects where id = ${id}`;
  if (!p) return null;
  const docs = await db()`
    select d.id, d.title, d.pages, d.created_at,
           (select count(*)::int from at_chunks c where c.document_id = d.id) as chunks
    from at_documents d where d.project_id = ${id} order by d.created_at`;
  const tasks = await db()`
    select id, title, due_at, done from at_tasks where project_id = ${id}
    order by (due_at is null), due_at, created_at`;
  return {
    id: p.id,
    title: p.title,
    createdAt: Number(p.created_at),
    documents: docs.map((d) => ({
      id: d.id,
      title: d.title,
      pages: d.pages,
      chunks: d.chunks,
      createdAt: Number(d.created_at),
    })),
    tasks: tasks.map((t) => ({ id: t.id, title: t.title, due_at: num(t.due_at), done: t.done })),
  };
}

export async function addDocument({ id, projectId, title, pages }) {
  await db()`insert into at_documents (id, project_id, title, pages, created_at)
    values (${id}, ${projectId}, ${title}, ${pages}, ${Date.now()})`;
}

/** rows: [{id, project_id, document_id, page, text, embedding}] — satu statement via jsonb. */
export async function insertChunks(rows) {
  if (!rows.length) return;
  await db()`insert into at_chunks (id, project_id, document_id, page, text, embedding)
    select * from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb)
    as x(id text, project_id text, document_id text, page int, text text, embedding jsonb)`;
}

export async function getDocumentProject(id) {
  const [row] = await db()`select project_id from at_documents where id = ${id}`;
  return row?.project_id ?? null;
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
