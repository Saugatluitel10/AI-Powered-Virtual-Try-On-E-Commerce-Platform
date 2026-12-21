# Archived cloud infrastructure

These files are historical references to the earlier SaaS design, retained for
potential future use. They are **not active** and are not a supported deployment
procedure for the college project.

- `workflows/deploy.yml` formerly attempted automatic Vercel, Railway and Modal
  deployments after CI.
- `workflows/doppler-sync.yml` formerly synced service secrets.
- `docker-compose.yml`, `api.Dockerfile` and `railway.json`, `vercel.json` and `doppler.yaml` are original
  configurations. They refer to the old folder structure, npm lockfiles and
  external services, and must be reworked before any future cloud deployment.
- `CLAUDE-cloud.md` preserves the old architecture and development notes.

No credentials or services from these references are required to run, build,
or test the local demonstration. The reusable Express and Python code remains
in place under `apps/api` and `apps/ai-service`.
