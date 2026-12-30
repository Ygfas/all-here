# All Three

**A local-first thesis workspace for Indonesian students — no account required.**

Read your sources, test your data, draft your chapters, get supervisor feedback, and keep your deadlines in one project. Indonesian UI, one shared edit link, no sign-up.

> Bahasa Indonesia: [README.id.md](README.id.md)

![Workspace](docs/screenshots/workspace-desktop.png)

## Why another thesis app?

| | All Three | Zotero / Mendeley | Notion / Obsidian | SPSS / JASP | Google Docs |
|---|---|---|---|---|---|
| No account, edit-link ownership | ✅ | — | — | — | — |
| CSV cleaning + statistics in the browser (no upload) | ✅ | — | — | desktop only | — |
| PDF Q&A with page citations | ✅ | — | — | — | — |
| Citation manager + APA/Chicago/IEEE + BibTeX/RIS/DOI | ✅ | ✅ | — | — | — |
| Qualitative coding + theme matrix | ✅ | — | manual | — | — |
| Supervisor link with verify + comments | ✅ | — | shared doc | — | shared doc |
| Works without any API key | ✅ | ✅ | ✅ | ✅ | ✅ |
| Academic reference search (OpenAlex + Crossref fallback) | ✅ | — | ✅ | — | — |
| Word `.docx` import → instant critical review → clean `.docx` export | ✅ | — | — | — | export only |

All Three is not a replacement for a reference manager or a full statistics suite. It is the **glue**: one workflow for small-to-medium undergraduate theses, with privacy-friendly browser-side statistics and a two-way supervisor link that needs no accounts. Its distinctive loop: import your Word `.docx`, get an immediate critical-review score and citation check, then export a formatted `.docx` with bibliography — no account, no setup.

## Features

### Getting started
- **Home & onboarding**: one-click demo project with sample data (`POST /api/demo`), a 3-step onboarding card on empty projects, and six sidebar groups (Ringkasan, Bahan, Tulis, Data & Waktu, Bimbingan, Laporan & Sidang) with sub-tabs instead of a flat 16-tab list.
- **Cross-faculty templates**: quantitative, qualitative, mixed methods, R&D, internship/PKL report, and paper — each fills tasks, milestones, chapter outline, admin checklist, and starter notes; the home page previews the outline before you create the project.
- **Guide (Panduan)**: adaptive six-step workflow with automatic status (Done / Active step / Not yet) and a "Continue this step" button, a decision helper for choosing statistical tests, and a searchable glossary of thesis terms. The summary card also links straight to the next step.
- **Manuscript flow**: per-chapter save state ("Unsaved / Saved"), "Save & next chapter", and a before-unload warning when drafts are unsaved; applying CSV cleaning keeps the before→after report and shows a toast.
- **Critical review (Uji kritis)**: heuristic manuscript check without an LLM — unsupported claims, causal claims without evidence, weak words, long paragraphs, empty chapters, and citation/bibliography mismatches — with a 0–100 score and a copyable fix list.
- **Feedback**: in-app confirmation dialogs and toasts, with undo for deleted quotes, notes, corpus items, and comments.

### Sources & references
- **Files**: upload PDFs (max 12 MB / 80 pages), tag chapter (Bab 1–5, Proposal, Journal, Other) and status (Draft/Revision/Final); non-PDF files are tracked as links.
- **Ask**: one box routes questions to your PDFs or your dataset; answers cite document name and page. Works extractively with no API key; an optional OpenAI-compatible LLM can synthesize answers.
- **Quotes**: save quotes with author/year/title/page/source/chapter; import BibTeX/RIS files or DOI via CrossRef; **search academic references by keyword (OpenAlex with automatic Crossref fallback, no API key) and add results in one click**; copy or download bibliography in APA, Chicago, or IEEE; in-text citations; BibTeX export; check citations in PDFs and in the manuscript against the bibliography.
- **Corpus**: paste YouTube/TikTok/X links or article/web page URLs (public HTML only; local/private hosts blocked); the server extracts metadata, TikTok captions, X post text, and article text (SSRF-guarded fetch, 1.5 MB limit), optionally fetch public YouTube comments (innertube, no login), **search YouTube videos by keyword inside the app (no API key) and add results to the corpus in one click**, convert corpus to CSV, or use the optional Python CLI (`scripts/riset/fetch.py`).

### Writing
- **Manuscript** (Naskah): per-chapter draft editor with word targets and progress, insert citations from your library (APA/Chicago/IEEE), check manuscript citations, **import a real `.docx`** (Bab I–V headings mapped automatically, saved to chapters, then immediately scored by the critical-review engine), export combined `.md`, `.doc`, or a **real `.docx`** with bibliography.
- **Qualitative coding** (Koding): quote → code → theme → source, theme groups, theme × source matrix, Markdown summary for Chapter 4.
- **Audio transcription (STT)**: upload interview audio, transcribe via an OpenAI/Whisper-compatible API, save as a note. Optional; needs `STT_API_KEY`.
- **Notes**: Obsidian-style notes with `[[links]]`, backlinks, and an SVG graph map.

### Data & statistics (all in the browser — CSV never uploaded)
- Upload CSV, clean it first: trim, decimal commas, force numeric, drop empty/duplicate rows, impute missing values (mean/median/mode), before→after report, download cleaned CSV. A test-choice helper ("Bingung pilih uji?") recommends a test from your goal, paired/unpaired design, normality, and homogeneity.
- Tests with tables, charts and Indonesian interpretation paragraphs: descriptive stats, Pearson, regression, independent t-test, chi-square, **Shapiro-Wilk, Levene, Cronbach alpha + item-total validity, Spearman, Mann-Whitney U, paired Wilcoxon, one-way ANOVA, paired t-test, Welch t-test, ANOVA + pairwise Bonferroni**.
- Reference values validated against SciPy in `tests/statlanjut.test.js`.

### Supervision, deadlines & reporting
- **Supervision**: per-chapter supervisor notes, done checkboxes, supervisor verification via a read-only link, summary to copy for the next meeting.
- **Meetings**: date, agenda, outcome, follow-ups (auto-added to supervision revisions), `.ics` export.
- **Share**: supervisor link (read + comment) and editor link (can edit), expiry (permanent/7/30/90 days), comments, activity log; tokens hashed in DB.
- **Supervisor room** (`/dosen`): all projects opened via access links on this device, readiness, open comments/revisions, next milestone.
- **Deadlines**: paste task chats; relative/absolute Indonesian dates are parsed, editable, exportable to `.ics`.
- **Timeline & checklist**: milestones, chapter progress, 18-item checklist, 16-syllabus outline; project templates (quantitative, qualitative, paper).
- **Version history**: up to 20 project snapshots, restore with automatic backup of current state.
- **Writing log**: daily words/minutes, streak, 14-day chart.
- **Readiness score & report**: print-ready supervision report (print dialog → PDF); defense practice questions generated from PDF text.
- **Backup**: download/restore full project JSON (PDF chunks and local CSVs excluded).

### Optional LLM assistant
With `LLM_API_KEY`: paraphrase, summarize, weak-argument check, and defense questions in the Manuscript tab, plus synthesized literature answers in Ask. Without a key everything still works (extractive answers, heuristic questions).

## Quick start

Requirements: Node.js >= 20.9, npm, and a [Neon](https://neon.tech) Postgres database (free tier works). All Three uses `@neondatabase/serverless` over HTTP, so a plain local Postgres URL is not supported.

```bash
git clone https://github.com/OWNER/REPO.git
cd REPO
npm install
cp .env.example .env       # fill DATABASE_URL
npm run migrate            # ok: 20 tabel
npm run seed               # optional demo project
npm run dev -- -p 3100     # http://localhost:3100
```

Production locally: `npm run build && npx next start -p 3100`.

## Environment variables

| Key | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Neon Postgres connection string; tables are prefixed `at_` |
| `LLM_BASE_URL` | no | Default `https://openrouter.ai/api/v1` |
| `LLM_API_KEY` | no | OpenAI-compatible key; enables Ask synthesis and Manuscript assistant |
| `LLM_MODEL` | no | Default `openai/gpt-4o-mini` |
| `STT_API_KEY` | no | OpenAI/Whisper-compatible key for interview transcription |
| `STT_BASE_URL` | no | Default `https://api.openai.com/v1` |
| `STT_MODEL` | no | Default `whisper-1` |
| `EMBED_MODEL` | no | Default `Xenova/multilingual-e5-small` (384-dim, `query:`/`passage:` prefixes) |

Never commit `.env`. On a public deployment, add per-IP rate limiting before enabling key-backed endpoints — see [SECURITY.md](SECURITY.md).

## Scripts

```bash
npm run dev        # next dev
npm run build      # next build
npm run start      # next start
npm test           # vitest: 41 files, 281 tests
npm run lint       # eslint (next core-web-vitals)
npm run migrate    # idempotent schema migration (20 tables)
npm run seed       # create a demo project
```

Extra checks: `node scripts/check-embed.mjs`, `node scripts/check-pdf.mjs path/to/file.pdf`.

## Testing

- `npm test` — 41 files / 281 unit tests covering CSV, statistics (reference values from SciPy), interpretation, router, deadlines, ICS, retrieval, LLM, PDF, auth, templates, quotes, DOI, reference search, YouTube search, links, YouTube comments, cleaning, coding, manuscript, meetings, defense questions, timeline, reports, citations, checklist, readiness, writing log, references, search, backup, notes, outline, collaboration, recovery, snapshots, critical review, method guidance, web article extraction, .docx import/export, and STT.
- `npm run lint` — Next.js core-web-vitals ESLint config.
- CI runs lint + tests + build on every push and PR (`.github/workflows/ci.yml`).

## How it works (short version)

- **Ownership without accounts**: the browser stores the owner's `editKey` in `localStorage`; an `#k=<editKey>` link transfers edit rights (the fragment is cleaned from the address bar). Links without `#k=` are read-only. Share links use `#s=<token>`; the server stores only SHA-256 hashes and shows raw tokens once.
- **PDF & Ask**: PDFs are parsed per page by `pdfjs-dist`, chunked (~900 chars, 150 overlap), embedded server-side with the small e5 model, stored as JSONB in `at_chunks`. Search is brute-force cosine over project chunks (top 5). Scanned PDFs without text are rejected clearly.
- **Statistics**: computed entirely in the browser with `jstat` (`src/lib/stat.js`, `statlanjut.js`, `run.js`, `interpret.js`); datasets live in `localStorage` (`at:dataset:<projectId>`), never uploaded.
- **Storage**: Neon Postgres with `at_` prefixed tables; migrations are in `scripts/migrate.mjs`; backups/restores/snapshots are transactional.
- **UI**: Next.js App Router (JSX), Tailwind CSS v4, glass × neumorph theme; icons from `react-icons/fi`.

## Deploy

Set `DATABASE_URL` (and optional keys) on Vercel, run `npm run migrate` once against the production database, then deploy as a normal Next.js app. `next.config.mjs` marks `pdfjs-dist`, `@huggingface/transformers`, and `onnxruntime-node` as `serverExternalPackages`.

Known platform limits: serverless request bodies are ~4.5 MB, so large PDFs/audio need direct uploads (presigned URLs) on Vercel; local PDF/corpus embedding downloads a model on first use.

## Project structure

```
app/                 layout, globals.css, home, p/[id] workspace, dosen, api routes
src/lib/             pure domain logic: db, auth, stat, statlanjut, interpret, router, run,
                     deadline, ics, retrieval, pdf, embed, llm, stt, skripsi, kutipan, doi,
                     tautan, komentar, clean, koding, naskah, pertemuan, sidang, timeline,
                     laporan, sitasi, checklist, siap, log, referensi, cari, backup, catatan,
                     alur, kolab, template, pemulihan, snapshot, versi, kritis, panduan, halaman, docx
src/components/      UI panels and shared primitives (ui.jsx, umpan.jsx)
tests/               41 vitest files (pure logic, offline)
scripts/             migrate.mjs, seed.mjs, check-embed.mjs, check-pdf.mjs, riset/fetch.py
docs/screenshots/    desktop & mobile screenshots
```

## Known limitations

- **Not a plagiarism checker** and not a substitute for careful academic review; every statistic, paraphrase, citation, and generated question must be checked by the student.
- **Statistics scope**: Shapiro-Wilk uses Royston's approximation (3–5,000 values); Cronbach validity uses significance (not r-table); ANOVA follow-up is pairwise Bonferroni (not Tukey HSD); multiple regression is not implemented yet.
- **AI features need keys and have no built-in rate limit** (`/ask`, `/asisten`, `/transkrip`). Set up rate limiting before exposing them publicly.
- **Scraping**: YouTube metadata/comments use public endpoints and can break or hit platform limits; TikTok/X comments are not supported. Respect platform terms and copyright.
- **Files**: non-PDF files are catalogued as links only; OCR is not implemented (scanned PDFs are rejected); Vercel body limit ~4.5 MB.
- **Export**: real `.docx` is supported for manuscripts (legacy `.doc` is still Word-compatible HTML); `.docx` import maps headings "BAB I–V" heuristically and puts text before BAB I in the Umum tab; old binary `.doc` must be re-saved as `.docx` first. Word targets sync is manual (not yet linked to the writing log).
- **Collab model**: bearer links in URL fragments; anyone with the link has access until revoked/expired.
- Full list of implementation caveats (Indonesian) is in [README.id.md](README.id.md).

## Roadmap

- [ ] Rate limiting + security headers
- [ ] Hosted live demo deployment (the home page demo button already creates a sample project)
- [ ] PDF reader → quote capture
- [ ] PWA/offline shell and mobile navigation drawer
- [ ] Multiple regression, r-table validity, Tukey HSD
- [ ] English UI toggle
- [ ] E2E tests (Playwright) and API integration tests in CI

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). For security reports, follow [SECURITY.md](SECURITY.md).

If you are a student or lecturer who finds this useful, a star ⭐ and feedback go a long way.

## License

[MIT](LICENSE) © 2026 All Three contributors
