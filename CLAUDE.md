# prashna.clo — current project conventions

This is a zero-cost, local-first Bachelor's final-year project. The primary
application is `apps/web` (Next.js 16, React 19, TypeScript, Tailwind and Zustand).
Read `README.md` and `docs/architecture.md` for current scope and commands.

- Use the exact Node and pnpm versions in `.node-version` and `package.json`.
- Use the single root `pnpm-lock.yaml`; do not add npm or yarn lockfiles.
- Preserve working local shopping flows and never require paid services or credentials.
- Label payment simulations and AI limitations honestly. Do not send user photos to a remote service.
- Follow `apps/web/AGENTS.md` and the installed Next.js documentation.
- Treat `apps/api`, `apps/ai-service`, and SDK/embed packages as legacy
  references until the relevant phase reconnects or replaces their functionality.
- Phase 3 will add a separate SQLite-backed local persistence/API layer, not
  change the archival PostgreSQL schema in place.
- Phase 4 will build a 2D pose-based virtual fitting room. Phase 1's Pose Lab is
  a technical proof of concept, not a completed try-on feature.
- Run lint, type checking, tests and build after edits. Do not push or deploy
  to remote services unless the user explicitly requests it.
