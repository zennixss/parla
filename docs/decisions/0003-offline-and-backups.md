# 0003: Offline mode and backups

**Decision:** Parla is installable and works offline. A service worker (`public/sw.js`) caches the app files with a network-first strategy, so updates arrive at once when online and the app still opens offline. API calls are never cached.

**Progress safety:** progress is saved on the device on every answer, pushed to Cloudflare D1 when online, and pulled on start if the cloud copy is newer. D1 Time Travel restores the database to any minute in the last 7 days on the free plan. For longer history, a scheduled export to R2 can be added later (free tier).

**Why:** learners practice on the bus and on weak connections; losing progress would break trust.
