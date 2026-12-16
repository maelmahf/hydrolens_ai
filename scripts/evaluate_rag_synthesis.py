#!/usr/bin/env python3
"""Real local regression evaluation. No model mocks; source integrity != entailment."""
import argparse
import asyncio
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import time
import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / '.env', override=False)
QUESTION = 'What machine learning and deep learning techniques were used to map the Al-Haouz-Mejjate aquifer geometry, and what were their results?'

async def main(args):
    corpus = json.loads(args.corpus.read_text())
    cases = ([] if args.skip_exact else [{'id':'exact-methods-results','question':QUESTION,'answerable':True}]) + [c for c in corpus['cases'] if c['category'] != 'numerical-tool']
    if args.only_exact: cases = cases[:1]
    results = []
    async with httpx.AsyncClient(timeout=240, headers={"X-API-Key": os.getenv("API_TOKEN", "")}) as client:
        response=await client.get(args.api+'/api/documents');response.raise_for_status()
        document=next(d for d in response.json() if d.get('doi')==corpus['source']['doi'] or d.get('filename')==corpus['source'].get('filename'))
        response=await client.get(args.api+f'/api/documents/{document["id"]}/chunks');response.raise_for_status()
        chunks={c['id']:c for c in response.json()}
        for case in cases:
            started=time.perf_counter()
            response=await client.post(args.api+'/api/chat',json={'question':case['question'],'document_id':None if args.all_documents else document['id'],'top_k':args.top_k});response.raise_for_status()
            answer=response.json()
            citations=answer['citations']
            valid=all(c['id'] in chunks and c['document_id']==document['id'] and c['page']==chunks[c['id']]['page'] and c['excerpt'] in chunks[c['id']]['text'] for c in citations)
            record={'id':case['id'],'question':case['question'],'expected_answerable':case['answerable'],
                    'answerability_correct':not answer['abstained'] if case['answerable'] else answer['abstained'],
                    'citation_integrity':valid,'unique_citations':len({c['id'] for c in citations})==len(citations),
                    'elapsed_ms':round((time.perf_counter()-started)*1000,1),'response':answer}
            if 'expected_quote' in case and case['answerable']:
                record['expected_source_excerpt_retrieved']=any(c['page']==case['expected_page'] and case['expected_quote'] in c['excerpt'] for c in citations)
            if case['id']=='exact-methods-results':
                text=answer['answer'].lower()
                record['coverage_checks']={
                    'generated':answer.get('answer_mode')=='generated',
                    'model_families':all(x in text for x in ('regression','neural','support vector','tree')),
                    'gpr_test_metrics':'61.15' in text and '0.89' in text,
                    'bivariate_result':'bivariate' in text and '72' in text,
                    'no_metadata_dump':not any(x in text for x in ('received:','lhoussaine el mezouary','vol.:','published online:')),
                    'multivariate_ann_comparison':'54.14' in text or '54.1' in text,
                }
            results.append(record)
            print(json.dumps({k:v for k,v in record.items() if k!='response'},ensure_ascii=False),flush=True)
            out={'created_at':datetime.now(timezone.utc).isoformat(),'api':args.api,'top_k':args.top_k,'all_documents':args.all_documents,'results':results,
                'summary':{'cases':len(results),'answerability_correct':sum(r['answerability_correct'] for r in results),
                    'citation_integrity_pass':sum(r['citation_integrity'] for r in results)},
                'limitations':['Citation integrity is exact source membership, not a semantic entailment or source-truth score.','Single-paper development regression set, not held-out scientific validation.','Check the exact answer claim by claim against EXPECTED_ANSWER.md.']}
            args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_text(json.dumps(out,indent=2,ensure_ascii=False))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--api',default='http://127.0.0.1:8012');p.add_argument('--top-k',type=int,default=8,choices=range(1,9));p.add_argument('--only-exact',action='store_true');p.add_argument('--corpus',type=Path,default=ROOT/'datasets/rag_evaluation.json');p.add_argument('--skip-exact',action='store_true');p.add_argument('--all-documents',action='store_true');p.add_argument('--out',type=Path,default=ROOT/'docs/evaluation/rag-fix/regression.json');asyncio.run(main(p.parse_args()))
