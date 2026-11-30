# Parla

Parla (Italian for "speak") is an English-learning game for adults.

A web app that fixes English spelling for good. It finds your level with an adaptive placement test, maps it to the CEFR scale (A1–C2, the scale IELTS and TOEFL report against), builds a plan with a timeline to your goal, and trains you every day with dictation, quizzes, gap-fills, flashcards and spaced repetition.

American spelling is the default. A dedicated chapter teaches US and UK spellings side by side (center / centre) with flags and landmarks as memory cues.

## What's in v0.2

- 1,520 words from A1 to C2, each with a meaning and example sentence
- Spelling rules chapter (9 lessons), badges, weekly goal and streak freeze
- Installable on phone and desktop, works offline

## What came in v0.1

- Name, then placement test (adaptive: dictation + pick the spelling), result on the CEFR scale
- Goal and daily minutes, with a level-by-level timeline
- Journey with checkpoints: Spelling path (A1–C2), Classic mix-ups, US and UK spelling, locked future chapters
- Exercise types: Listen and type, Look-cover-write, Pick the spelling, Fill the gaps, Choose the right word, US or UK?, Switch the spelling, Flashcards
- Letter-by-letter correction tiles, spaced repetition (Leitner boxes), XP, daily goal, streaks
- Words screen (weakest and mastered words) and Progress dashboard (accuracy, 14-day chart, level mastery, CEFR/IELTS/TOEFL table)
- Cloud save in Cloudflare D1, sync to another device with a sync code

## Folders

| Folder | What it holds |
|---|---|
| `public/` | The web app (HTML, CSS, JavaScript; no build step) |
| `public/js/content.js` | All learning content: words by CEFR level, mix-ups, US/UK pairs |
| `src/worker.js` | The Cloudflare Worker: serves the app and the `/api` (accounts, progress) |
| `migrations/` | Database tables for Cloudflare D1 |
| `docs/` | Roadmap, feature list, decisions, design and content rules, Cloudflare setup |

## Run it on your computer

```
npm install
npm run db:migrate:local
npm run dev
```
Then open http://localhost:8787.

## Publish

See [docs/CLOUDFLARE.md](docs/CLOUDFLARE.md).
