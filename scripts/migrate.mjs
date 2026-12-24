import path from "node:path";
import { createHash } from "node:crypto";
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
await sql`create table if not exists at_revisions (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  chapter text not null default 'umum',
  note text not null,
  done boolean not null default false,
  created_at bigint not null,
  done_at bigint
)`;
await sql`create index if not exists idx_at_revisions_project on at_revisions(project_id)`;
await sql`create table if not exists at_quotes (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  text text not null,
  author text not null,
  year integer not null,
  title text not null,
  source text,
  page text,
  url text,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_quotes_project on at_quotes(project_id)`;
await sql`create table if not exists at_milestones (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  title text not null,
  due_at bigint,
  done boolean not null default false,
  done_at bigint,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_milestones_project on at_milestones(project_id)`;
await sql`create table if not exists at_checklist (
  project_id text not null references at_projects(id) on delete cascade,
  kind text not null,
  idx integer not null,
  done boolean not null default false,
  done_at bigint,
  primary key (project_id, kind, idx)
)`;
await sql`create table if not exists at_logs (
  project_id text not null references at_projects(id) on delete cascade,
  day text not null,
  words integer not null default 0,
  minutes integer not null default 0,
  primary key (project_id, day)
)`;
await sql`create table if not exists at_notes (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  title text not null,
  body text not null default '',
  created_at bigint not null,
  updated_at bigint not null
)`;
await sql`create index if not exists idx_at_notes_project on at_notes(project_id)`;
await sql`create table if not exists at_outline (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  chapter text not null,
  title text not null,
  done boolean not null default false,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_outline_project on at_outline(project_id)`;
await sql`create table if not exists at_admin (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  title text not null,
  url text,
  done boolean not null default false,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_admin_project on at_admin(project_id)`;
await sql`create table if not exists at_shares (
  token text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  role text not null default 'dosen',
  label text not null default '',
  revoked boolean not null default false,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_shares_project on at_shares(project_id)`;
await sql`create table if not exists at_comments (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  target text not null default 'umum',
  author_role text not null default 'dosen',
  author_name text not null default '',
  body text not null,
  resolved boolean not null default false,
  created_at bigint not null,
  resolved_at bigint
)`;
await sql`create index if not exists idx_at_comments_project on at_comments(project_id)`;
await sql`create table if not exists at_activity (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  actor_role text not null,
  actor_name text not null default '',
  aksi text not null,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_activity_project on at_activity(project_id)`;
await sql`alter table at_shares add column if not exists expires_at bigint`;
await sql`alter table at_revisions add column if not exists verified boolean not null default false`;
await sql`alter table at_revisions add column if not exists verified_by text`;
await sql`alter table at_revisions add column if not exists verified_at bigint`;
await sql`create table if not exists at_snapshots (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  label text not null default '',
  ringkas jsonb not null default '{}',
  data jsonb not null,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_snapshots_project on at_snapshots(project_id)`;
await sql`alter table at_documents add column if not exists kind text not null default 'lainnya'`;
await sql`alter table at_documents add column if not exists status text not null default 'draf'`;
await sql`alter table at_documents add column if not exists url text`;
await sql`alter table at_quotes add column if not exists chapter text not null default 'umum'`;
await sql`create table if not exists at_korpus (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  url text not null,
  source text not null default 'web',
  author text,
  title text,
  body text not null default '',
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_korpus_project on at_korpus(project_id)`;
await sql`create table if not exists at_codes (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  code text not null,
  quote text not null,
  source text,
  theme text,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_codes_project on at_codes(project_id)`;
await sql`create table if not exists at_naskah (
  project_id text not null references at_projects(id) on delete cascade,
  chapter text not null,
  body text not null default '',
  target integer not null default 0,
  updated_at bigint not null,
  primary key (project_id, chapter)
)`;
await sql`create table if not exists at_pertemuan (
  id text primary key,
  project_id text not null references at_projects(id) on delete cascade,
  date_at bigint not null,
  agenda text not null,
  hasil text not null default '',
  tindak_lanjut text,
  created_at bigint not null
)`;
await sql`create index if not exists idx_at_pertemuan_project on at_pertemuan(project_id)`;

// Token share lama (32 hex plaintext) → simpan sebagai hash SHA-256.
const lama = await sql`select token from at_shares where length(token) = 32`;
for (const r of lama) {
  const hash = createHash("sha256").update(r.token).digest("hex");
  await sql`update at_shares set token = ${hash} where token = ${r.token}`;
}
if (lama.length) console.log(`token share di-hash: ${lama.length}`);

const [row] = await sql`
  select count(*)::int as n from information_schema.tables
  where table_schema = 'public' and table_name in ('at_projects', 'at_documents', 'at_chunks', 'at_tasks', 'at_revisions', 'at_quotes', 'at_milestones', 'at_checklist', 'at_logs', 'at_notes', 'at_outline', 'at_admin', 'at_shares', 'at_comments', 'at_activity', 'at_snapshots', 'at_korpus', 'at_codes', 'at_naskah', 'at_pertemuan')`;
console.log(`ok: ${row.n} tabel`);
