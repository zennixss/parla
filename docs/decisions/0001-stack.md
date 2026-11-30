# 0001: App stack

**Decision:** One Cloudflare Worker serves a no-build web app (plain HTML, CSS and JavaScript modules) and a small JSON API; progress is stored in Cloudflare D1.

**Why:** Fast on any phone, nothing to compile, free tier is enough for early users, one place to deploy. Same Cloudflare account as the owner's other projects. A framework can be introduced later with a new decision if the app grows.

**Sign-in for v0.1:** no password. The app creates a learner (name only) and keeps a private key on the device; a short sync code restores progress on another device. Email or Google sign-in comes before selling (F-021). Sync codes have about 40 bits of randomness; add rate limiting on `/api/restore` before public launch.
