# HydroLens project skills

Project skills live in `.agents/skills/`. Codex may select a skill when its description matches the current task; load only relevant skills. Explicit invocation: `$hydrolens-backend implement a validated observation endpoint`. These skills supplement repository instructions without replacing them.

| Skill | When to use |
|---|---|
| `hydrolens-architect` | Use when changing module boundaries, persistence models or public contracts; not for isolated styling fixes. |
| `hydrolens-frontend` | Use for dashboard pages, components, navigation and browser interactions; not for mobile or API-only work. |
| `hydrolens-backend` | Use for FastAPI routes, request validation, service logic or persistence; not for dashboard styling. |
| `hydrolens-rag-engineer` | Use for document ingestion, chunking, embeddings, hybrid retrieval, reranking or local answer generation; not for ordinary dashboard statistics. |
| `hydrolens-gis-engineer` | Use for spatial schemas, coordinate transformations, geographic maps and dataset imports; not for nonspatial charts. |
| `hydrolens-scientific-validator` | Use for scientific claims, calculations, interpretation and dataset validation; not for purely cosmetic changes. |
| `hydrolens-devops` | Use for containers, CI, reverse proxy, health checks, logging, resource limits or backup workflows; not for ordinary UI features. |
| `hydrolens-hpc` | Use for SLURM, CPU/GPU allocation, quantization or LLM benchmarks; not for general local development. |
| `hydrolens-qa` | Use when testing changed behavior, debugging regressions or verifying completion; run relevant layers rather than unrelated full infrastructure checks. |
| `hydrolens-mobile` | Use for Expo/React Native screens, SQLite persistence or mobile synchronization; not for Next.js web work. |
| `hydrolens-demo` | Use for interview walkthroughs, demonstration fixtures, architecture explanations and technical Q&A; not for implementing unrelated features. |

## Using and validating skills

Read the selected SKILL.md, follow its implementation guidance, execute applicable validation commands, and compare results with its acceptance criteria. Combine roles only when a task crosses boundaries. Example: backend + scientific-validator for a numerical API; frontend + qa for a dashboard journey.

Run `python3 scripts/validate_skills.py` for all eleven structures. The official creator validator can also be run as `python3 ~/.codex/skills/.system/skill-creator/scripts/quick_validate.py .agents/skills/hydrolens-backend`. Structural validation does not certify behavior.

## Current command availability

The initial MVP provides `python3 -m pytest backend/tests -q`, frontend `npm run typecheck`, `npm run build` and `npm run test:e2e`. Browser tests launch both servers. Install backend requirements and run `npm ci` first. Docker, RAG, PostGIS, mobile and HPC checks apply only as those subsystems are introduced. Example HPC paths must be replaced with actual jobs; commands for missing subsystems must be reported as not run.
