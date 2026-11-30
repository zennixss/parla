# Content rules

- Words live in `public/js/words/a1.js` to `c2.js`, one per line: `word|short meaning|example with ___|misspelling,misspelling`. Run `node scripts/check-words.mjs` after every change; it rejects duplicates, missing fields, examples without exactly one `___`, and misspellings equal to the word.
- Meanings and examples are written for Parla in plain words; they are not copied from any dictionary.
- Misspellings must be real wrong spellings, never the British spelling of the word (British forms are taught as correct in the US and UK chapter).
- Spelling rules live in `public/js/rules.js`; mix-ups and US/UK pairs in `public/js/content.js`.
- Every word has a CEFR level (A1–C2), American spelling, and 1–3 real common misspellings (used as quiz distractors and to choose which letters to hide in gap-fills).
- Words that sound like other words (piece/peace) need a context sentence with `___` where the word goes; it is read aloud in dictation.
- US/UK pairs are grouped by rule with a one-line tip. Only true spelling differences go here; vocabulary differences (apartment/flat) belong to the Everyday speech chapter.
- Check spellings against Merriam-Webster (US) and the Cambridge or Oxford dictionary (UK) before adding.
- Never add copyrighted text: song lyrics, movie scripts or subtitles, book passages. Idioms will use original example scenes.
