#!/usr/bin/env python3
"""Measure actual local retrieval/answer/citation behavior; never substitutes model mocks."""

import argparse
import asyncio
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import statistics
import sys
import time
import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from backend.app.db import SessionLocal
from backend.app.rag.retrieval import retrieve

ROOT = Path(__file__).resolve().parents[1]


async def evaluate(args):
    corpus = json.loads((ROOT / "datasets/rag_evaluation.json").read_text())
    headers = {"X-API-Key": os.getenv("API_TOKEN", "")}
    results = []
    async with httpx.AsyncClient(timeout=300, headers=headers) as client:
        docs = (await client.get(args.api + "/api/documents")).json()
        doc = next((d for d in docs if d.get("doi") == corpus["source"]["doi"]), None)
        if not doc:
            raise SystemExit(
                "Seed the bundled research paper first with scripts/seed_research.py"
            )
        chunks_response = await client.get(
            args.api + f"/api/documents/{doc['id']}/chunks"
        )
        chunks_response.raise_for_status()
        chunks = {c["id"]: c for c in chunks_response.json()}
        infra_response = await client.get(args.api + "/api/infrastructure")
        infra_response.raise_for_status()
        infra = infra_response.json()
        for case in corpus["cases"]:
            start = time.perf_counter()
            record = {
                "id": case["id"],
                "category": case["category"],
                "language": case["language"],
            }
            if case["category"] == "numerical-tool":
                if case["expected_tool"] == "calculate_water_balance":
                    inputs = {
                        k.replace("_mm_year", "_mm").replace("_m3_year", "_m3"): v
                        for k, v in case["tool_inputs"].items()
                    }
                    response = await client.post(
                        args.api + "/api/tools",
                        json={"name": "calculate_water_balance", "scenario": inputs},
                    )
                    response.raise_for_status()
                    r = response.json()["result"]
                    expected = case["expected_result"]
                    success = (
                        abs(r["recharge_m3"] - expected["recharge_m3_year"]) < 1e-6
                        and abs(
                            r["annual_balance_m3"] - expected["net_balance_m3_year"]
                        )
                        < 1e-6
                        and abs(
                            r["cumulative"][-1]["storage_change_m3"]
                            - expected["cumulative_change_m3"]
                        )
                        < 1e-6
                    )
                else:
                    response = await client.post(
                        args.api + "/api/tools",
                        json={"name": case["expected_tool"], **case["tool_inputs"]},
                    )
                    response.raise_for_status()
                    r = response.json()
                    values = r["result"]
                    expected = case["expected_result"]
                    success = (
                        len(values) == expected["days"]
                        and abs(
                            sum(x["precipitation_mm"] for x in values)
                            - expected["total_precipitation_mm"]
                        )
                        < 1e-9
                        and r["source"]["data_kind"] == "estimated"
                    )
                record.update(correct=success, result=r)
            else:
                async with SessionLocal() as session:
                    hits = await retrieve(
                        session, case["question"], doc["id"], args.top_k
                    )
                record["retrieved_pages"] = [c.page for c, _, _ in hits]
                record["retrieval_relevant"] = (
                    any(
                        c.page == case["expected_page"]
                        and case["expected_quote"] in c.text
                        for c, _, _ in hits
                    )
                    if case["answerable"]
                    else None
                )
                response = await client.post(
                    args.api + "/api/chat",
                    json={
                        "question": case["question"],
                        "document_id": doc["id"],
                        "top_k": args.top_k,
                    },
                )
                response.raise_for_status()
                answer = response.json()
                citations = answer["citations"]
                valid = sum(
                    1
                    for c in citations
                    if c["id"] in chunks
                    and c["document_id"] == doc["id"]
                    and c["page"] == chunks[c["id"]]["page"]
                    and c["excerpt"] in chunks[c["id"]]["text"]
                )
                # Extractive answer coverage is measured, not a claim of broad factual truth.
                record.update(
                    abstained=answer["abstained"],
                    citation_count=len(citations),
                    valid_citations=valid,
                    answer_supported=bool(citations)
                    and valid == len(citations)
                    and all(c["excerpt"] in answer["answer"] for c in citations),
                    expected_answer_found=any(
                        c["page"] == case["expected_page"]
                        and case["expected_quote"] in c["excerpt"]
                        for c in citations
                    )
                    if case["answerable"]
                    else None,
                    abstention_correct=(not answer["abstained"])
                    if case["answerable"]
                    else answer["abstained"],
                    answer=answer,
                )
            record["elapsed_ms"] = round((time.perf_counter() - start) * 1000, 2)
            results.append(record)
            print(
                json.dumps(
                    {k: v for k, v in record.items() if k not in ("answer", "result")},
                    ensure_ascii=False,
                ),
                flush=True,
            )
    papers = [r for r in results if r.get("retrieval_relevant") is not None]
    answers = [r for r in results if r.get("citation_count", 0) > 0]
    abstentions = [r for r in results if r.get("abstention_correct") is not None]
    total_citations = sum(r.get("citation_count", 0) for r in results)
    report = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "source": corpus["source"],
        "configuration": {"top_k": args.top_k, "infrastructure": infra},
        "summary": {
            "cases": len(results),
            "retrieval_recall_at_k": sum(r["retrieval_relevant"] for r in papers)
            / len(papers)
            if papers
            else None,
            "expected_answer_rate": sum(r["expected_answer_found"] for r in papers)
            / len(papers)
            if papers
            else None,
            "citation_accuracy": sum(r.get("valid_citations", 0) for r in results)
            / total_citations
            if total_citations
            else None,
            "extractive_support_rate": sum(r["answer_supported"] for r in answers)
            / len(answers)
            if answers
            else None,
            "answerability_decision_accuracy": sum(
                r["abstention_correct"] for r in abstentions
            )
            / len(abstentions)
            if abstentions
            else None,
            "median_total_case_ms": statistics.median(r["elapsed_ms"] for r in results),
        },
        "results": results,
        "limitations": [
            "Small manually verified single-paper benchmark, not an independent clinical/scientific validity assessment.",
            "Extractive support measures quotation integrity, not whether a source claim is true.",
            "Elapsed case time includes retrieval and separate inference; model timings appear inside answer.metrics.",
        ],
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2, ensure_ascii=False))
    print(json.dumps(report["summary"], indent=2))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--api", default="http://127.0.0.1:8000")
    p.add_argument("--top-k", type=int, choices=range(1, 9), default=4)
    p.add_argument("--out", type=Path, default=ROOT / ".hydrolens/rag-evaluation.json")
    asyncio.run(evaluate(p.parse_args()))
