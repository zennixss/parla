# How we work

## The flow of a feature

1. **Idea**: added to [docs/features/README.md](docs/features/README.md) and a GitHub issue.
2. **Planned**: it gets a version on the [roadmap](docs/ROADMAP.md) and, if bigger than a day, a short spec in `docs/features/F-xxx-name.md`: what it does, the rules, and "done when".
3. **Designed**: screens follow [docs/DESIGN.md](docs/DESIGN.md) and are approved by the owner.
4. **Build now**: the owner says "build now" and ticks which planned features go in; the rest move to the next build.
5. **In progress**: work on a branch `feature/F-xxx-short-name`.
6. **Review**: pull request; the Parla check (see CLAUDE.md) must pass.
7. **Done**: merged into `main`; Cloudflare deploys it automatically.

## Versions

`MAJOR.MINOR.PATCH` (0.1.0, 0.1.1 …). Each release gets a tag and a line in [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Rules that are never broken

- No secret (API tokens, keys) is ever committed.
- No copyrighted text (lyrics, scripts, book passages) is added as content.
- Levels are described as CEFR-aligned practice levels, never as official test scores.
