# Interview demonstration

## Reproduce

Follow README.md startup instructions. No seeding or reset command is needed: restarting the backend restores the same immutable eight-record dataset.

1. Open the dashboard and point out the synthetic-data banner and source limitations.
2. Show eight observations. Expected arithmetic means: pH 7.50, nitrate 6.50 mg/L and temperature 18.3 °C (display rounded from 18.2875).
3. Select Demo basin North: four records, mean nitrate 5.00 mg/L.
4. Export CSV; inspect the four records, data kind and provenance.
5. Filter from 2027-01-01: no results, null means and disabled export. Reset filters.
6. Inspect the browser at a narrow width; the table scrolls within its region.
7. Show `/docs` on the API and run the documented tests.

Only claim these journeys verified when their tests pass in the current environment. Test evidence is recorded in VALIDATION.md.

## Likely questions

- Why fixtures? They provide a deterministic vertical slice without fabricating real measurements; durable storage is the next boundary.
- Why FastAPI and Next.js? Typed request/response validation and a separate interactive client; a same-origin proxy keeps local setup simple.
- Is this AI already? No. The current slice is a foundation for grounded local retrieval and Ollama; no answer generation is implemented.
- What does mean pH mean? It is an arithmetic summary of fixture values, not the acidity of a physical mixture.
- Where are stations? Demo reaches have no real coordinates; maps require verified, licensed sources.
- How would this scale? Add indexed async persistence and bounded pagination before workload-driven workers or distributed services.
- What is untested? Production deployment, real datasets, mobile, cluster execution and model quality are not established by web/API tests.
