# Notes for Claude and other AI assistants

Language Master is a web app (desktop and mobile browsers) that trains English spelling first, and later grammar, everyday speech, idioms and accent. Default spelling is American; British variants are taught alongside. The working name is set in one place: `APP_NAME` in `public/js/app.js` (and the `<title>` in `public/index.html`).

Workflow rules adapted from the owner's Mark+ project:

- The owner (Joy) is new to software development: explain changes in plain words, keep `docs/ROADMAP.md` and `docs/features/README.md` up to date with every change, and record bigger choices as a new file in `docs/decisions/`.
- Plan, then build. Every request first goes into `docs/features/README.md` (and a GitHub issue once the repo exists). App code changes only after the owner says "build now". Before building, show the owner a checklist of everything planned for that build; unchecked items move to the next build.
- Work on a branch named `feature/F-xxx-short-name` and open a pull request; don't push to `main` directly unless the owner asks.
- Design follows the Language Master design rules in `docs/DESIGN.md`: clean, minimal, Apple-inspired; simple enough for a 15-year-old, made for adults (around 30). Game-like through progress, checkpoints and streaks, never childish.
- Learning content follows `docs/CONTENT.md`: every word has a CEFR level, American spelling first, and no copyrighted text (song lyrics, movie scripts, book passages) is ever added.
- Language Master check before every build, reported as "LM check: passed" or "failed" with the reason:
  1. No secrets or personal data committed (API tokens live in GitHub Secrets and Cloudflare only).
  2. Content check: spellings verified, CEFR level set, no copyrighted text.
  3. Honest claims: levels are "CEFR-aligned practice levels", never official IELTS or TOEFL scores.
  4. Works on a 390px phone and on desktop, keyboard-only, light and dark mode.
  5. No change that makes the app slower (no heavy framework or font without a decision record).
- Progress lives in Cloudflare D1 (database `langmaster`); schema changes go in a new file in `migrations/` and are never edited after they are applied.
