# 0006 Offline mode switch

Date: 2026-12-07. Status: accepted (Joy chose the current-level option).

## Choice
Account gets an Offline mode switch. When on, Parla saves the natural-voice clip of every word in the learner's current level (about 170 to 310 words) for the chosen accent, in the `parla-voice` cache. Lessons and the word bank are already saved by the service worker.

## Why only the current level
The free natural voice has a shared daily limit of 6,500 characters. One level is about 1,200 to 2,800 characters, so it fits in one day. All 1,520 words would take about 2 days and use the limit for every learner. When a checkpoint is passed, the next level is saved.

## Details
- Device setting only (`lm.offline.v1` in localStorage), not synced: the saved progress format does not change.
- Three downloads at a time; stops on the daily limit (503) or when offline and continues on the next app open or reconnect.
- Asks the browser for persistent storage so clips are not cleared.
- Words not saved (example sentences, mix-ups, US/UK and rule items) use the device voice offline.
- Turning it off stops saving; saved clips stay, because the natural voice reuses them.

## Later
The shared R2 bucket `parla-voice` would let all learners reuse clips, so offline downloads would not use the daily limit.
