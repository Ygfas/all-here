# Contributing to All Three

Thanks for taking the time to improve the project! All contributions are welcome: bug reports, docs, translations, UI polish, tests, and features.

## Development setup

Requirements: Node.js >= 20.9, npm, and a Neon Postgres database (free tier is enough).

```bash
npm install
cp .env.example .env      # fill DATABASE_URL
npm run migrate           # ok: 20 tabel
npm run seed              # optional demo project
npm run dev -- -p 3100
```

Useful checks before opening a PR:

```bash
npm test                  # unit tests (vitest)
npm run lint              # eslint
npm run build             # production build
```

## Pull requests

- Keep changes focused; one topic per PR.
- Add or update tests for pure logic in `src/lib/*` (we like small, offline tests).
- Preserve the constraints documented in `README.md` (validation at trust boundaries, `canEdit` on mutations, no `edit_key` in `GET` responses, no `dangerouslySetInnerHTML`).
- Do not commit `.env`, API keys, database dumps, or PDFs that you do not have rights to share.
- If you change the database schema, update `scripts/migrate.mjs` (idempotent `create table if not exists` / `add column if not exists`) and mention it in the PR.

## Reporting bugs

Open an issue using the bug report template. Include steps to reproduce, expected vs actual behavior, and browser/Node version. Do not paste real keys or student data.

## Security

Please report vulnerabilities privately — see [SECURITY.md](SECURITY.md).

## Code of Conduct

By participating you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contributions are licensed under the MIT License.
