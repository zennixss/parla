# Cloudflare setup

| Piece | Name | Status |
|---|---|---|
| D1 database (learners, progress) | `langmaster` (id 45e2fbc2-5038-45c0-80ef-5218be83e54b, Western Europe) | Created, tables applied |
| Worker (app + API) | `parla` | Deploys after one of the two options below |

## Option A: connect the GitHub repo in Cloudflare (simplest, same as Mark+)
1. Cloudflare dashboard → **Workers & Pages → Create → Import a repository**.
2. Pick this repo. Build command: leave empty. Deploy command: `npx wrangler deploy`.
3. Save. Cloudflare deploys now and on every push to `main`. The address will be `parla.<your-subdomain>.workers.dev`.

## Option B: GitHub Actions
Add repository secrets `CLOUDFLARE_API_TOKEN` (template "Edit Cloudflare Workers", plus D1 edit) and `CLOUDFLARE_ACCOUNT_ID`. The `deploy` workflow then publishes on every push to `main`. It skips quietly until the secrets exist.

## Safety
Tokens live only in GitHub Secrets and Cloudflare. The database stores names, a hashed device key, sync codes and learning progress; no emails or passwords in v0.1.

## Natural voice (v0.2.3)
`wrangler.jsonc` has an `ai` binding (Workers AI). Nothing to create; it is free up to 10,000 neurons a day. See docs/decisions/0005-natural-voice.md for the daily cap and the optional R2 bucket for later.
