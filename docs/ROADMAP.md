# HydroLens MVP roadmap

The initial slice is implemented: synthetic observation API, filters, summaries, trend visualization, CSV export and desktop/mobile web journeys. See VALIDATION.md for actual execution evidence.

Next increments, in dependency order:

1. Add async PostgreSQL/PostGIS storage, migrations and dataset provenance. Use verified real datasets with licenses; never label synthetic locations as real stations.
2. Add bounded document ingestion, local embeddings and lexical/vector hybrid retrieval. Track source offsets and content hashes.
3. Integrate Ollama with validated citations and explicit abstention. Evaluate retrieval, groundedness and prompt-injection resistance before showcasing AI answers.
4. Add a verified-coordinate map, then reproducible Docker/NGINX, CI, health/readiness and tested backup/restore workflows.
5. Add mobile offline SQLite with explicit synchronization/conflict policies if required. Introduce SLURM jobs only with a target cluster and measurable workload.

These are planned features, not hidden placeholder buttons. There is no production authentication or deployment yet; the current app is for local demonstration.
