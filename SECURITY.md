# Security Policy

## Reporting a vulnerability

Please do not open a public issue for security problems. Report them privately by contacting the maintainers (for example via the email on the repository owner's GitHub profile). Include a description, reproduction steps, and potential impact. We aim to acknowledge reports within a few days.

## Threat model & known design choices

All Three is a no-account workspace. Understanding these choices helps you deploy it safely:

- **Edit key** — the owner's `editKey` is stored in `localStorage` and can be shared through the URL fragment `#k=<editKey>`. Anyone with the link has edit rights. Do not use it on shared/public devices for sensitive data.
- **Share links** — supervisor/editor links (`#s=<token>`) are bearer tokens. The server stores only a SHA-256 hash of the token, and the raw token is shown once at creation. Revoke or expire links when no longer needed.
- **No built-in rate limiting** — endpoints that call external services or scrape metadata (`/api/projects/[id]/ask`, `/api/doi`, `/api/projects/[id]/korpus/ambil`, `/api/projects/[id]/korpus/komentar`, `/api/projects/[id]/transkrip`, `/api/projects/[id]/asisten`) should be protected by a per-IP rate limiter before public deployment.
- **Bring your own keys** — `LLM_API_KEY` and `STT_API_KEY` are server-side environment variables. Never expose them to the client or commit them.
- **Uploaded data** — PDFs and text are stored in the operator's Neon Postgres database. CSV datasets and per-project datasets stay in the browser's `localStorage` and are not uploaded.
- **Third-party scraping** — YouTube comments/metadata use public endpoints and may break or violate the platform's terms if abused; use responsibly and respect copyright.

## Supported versions

The latest release on the `main` branch is supported with security fixes.
