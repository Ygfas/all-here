import path from "node:path";
import { fileURLToPath } from "node:url";

try {
  process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".env"));
} catch {
  // .env tidak ada → pakai environment
}

const { db } = await import("../src/lib/db.js");
const sql = db();

await sql`create table if not exists at_projects (
  id text primary key,
  title text not null,
  edit_key text not null,
  created_at bigint not null
)`;
await sql`create table if not exists at_documents (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  title text not null,
  pages integer not null,
  created_at bigint not null
)`;
await sql`create table if not exists at_chunks (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  document_id text not null references at_documents(id) on delete cascade,
  page integer not null,
  text text not null,
  embedding jsonb not null
)`;
await sql`create index if not exists idx_at_chunks_project on at_chunks(project_id)`;
await sql`create table if not exists at_tasks (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  title text not null,
  due_at bigint,
  done boolean not null default false,
  created_at bigint not null
)`;

const [row] = await sql`
  select count(*)::int as n from information_schema.tables
  where table_schema = 'public' and table_name in ('at_projects', 'at_documents', 'at_chunks', 'at_tasks')`;
console.log(`ok: ${row.n} tabel`);
