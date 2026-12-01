# 0005 — Natural voice with Cloudflare Workers AI (v0.2.3)

Date: 2026-12-01. Requested by: Joy (browser voice too robotic; free only).

## Choice
Deepgram Aura-1 on Cloudflare Workers AI (`@cf/deepgram/aura-1`): voice "asteria" for American English, "athena" for British English. Called through the Parla Worker at `GET /api/tts?v=us|uk&t=text`.

## Why this one
- Free: Workers AI includes 10,000 neurons a day. Aura-1 uses about 1,364 neurons per 1,000 characters, half the cost of Aura-2. MeloTTS was retired by Cloudflare in November 2026.
- Google Translate's voice is not licensed for use in apps.

## How it stays free and safe
- Only text from Parla's own word bank (words, example sentences, US/UK pairs, rule answers, mix-ups) can be read. Anything else gets a 400 error, so nobody can use up the allowance.
- Daily cap of 6,500 characters (counted in the existing `events` table, user `_tts`, no migration). Past the cap, the Worker answers 503 and the app uses the device voice until the next day.
- Each clip is stored on the device (service worker cache `parla-voice`, plus a one-year browser cache header), so repeats cost nothing and work offline.
- The free allowance covers roughly 130 to 150 new clips a day across all learners.

## Next step when there are more learners
Store each clip once in a free R2 bucket (10 GB free) so all learners share it. Needs one action from Joy: create a bucket named `parla-voice` in Cloudflare (R2), then the Worker gets a `VOICE` binding. Without it, each device generates its own first copy.
