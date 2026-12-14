#!/usr/bin/env python3
"""Safe academy evidence: isolated API validation and real embedding/pgvector comparison.

No service stops, production writes, model downloads or destructive failure injection.
"""
import argparse
import asyncio
from datetime import datetime,timezone
import json
import math
import os
from pathlib import Path
import sys
import time
import httpx

ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'docs/academy/results'
MANIFEST=ROOT/'.hydrolens/academy/runtime.json'
sys.path.insert(0,str(ROOT))


def stamp():return datetime.now(timezone.utc).isoformat()
def save(name,value):
    OUT.mkdir(parents=True,exist_ok=True);(OUT/name).write_text(json.dumps(value,indent=2,ensure_ascii=False))

async def safe_api(m):
    cases=[]
    async with httpx.AsyncClient(base_url=m['api_url'],timeout=15) as client:
        specifications=[('health','GET','/health',None,200),('ready','GET','/ready',None,200),
            ('observations','GET','/api/observations',None,200),('real-estimates','GET','/api/environment',None,200),
            ('geojson','GET','/api/environment/geojson',None,200),
            ('invalid-date','GET','/api/observations?start=bad',None,422),
            ('reversed-dates','GET','/api/observations?start=2026-12-02&end=2026-12-01',None,422),
            ('negative-pumping','POST','/api/simulate',{'pumping_m3':-1},422),
            ('unknown-tool','POST','/api/tools',{'name':'execute_shell'},422),
            ('balance','POST','/api/simulate',{'precipitation_mm':60,'recharge_coefficient':1,'area_km2':1,'pumping_m3':75000,'inflow_m3':10000,'other_discharge_m3':15000,'outflow_m3':0,'years':3},200)]
        for label,method,path,payload,expected in specifications:
            r=await client.request(method,path,json=payload) if payload is not None else await client.request(method,path)
            record={'id':label,'method':method,'path':path,'expected_status':expected,'actual_status':r.status_code,'passed':r.status_code==expected}
            if label=='balance':
                data=r.json();record['recharge_m3']=data.get('recharge_m3');record['annual_balance_m3']=data.get('annual_balance_m3');record['cumulative']=data.get('cumulative')
                record['passed'] &= data.get('annual_balance_m3')==-20000 and data['cumulative'][-1]['storage_change_m3']==-60000
            if label=='real-estimates':record['records']=len(r.json().get('records',[]));record['data_kind']=r.json().get('provenance',{}).get('data_kind')
            cases.append(record)
    result={'executed_at':stamp(),'environment':'isolated academy API; dedicated PostgreSQL','passed':sum(c['passed'] for c in cases),'failed':sum(not c['passed'] for c in cases),'cases':cases}
    save('safe-api.json',result);print(json.dumps({'safe_api':result['passed'],'failed':result['failed']}))
    if result['failed']:raise SystemExit('Safe smoke failures recorded; inspect results.')

async def vectors(m):
    os.environ['DATABASE_URL']=m['database_url'];os.environ['DATA_DIR']=str(ROOT/'.hydrolens/academy/data')
    from backend.app.rag.ollama import embeddings
    from backend.app.settings import EMBEDDING_MODEL
    from sqlalchemy import text
    from sqlalchemy.ext.asyncio import create_async_engine
    sentences=['Groundwater recharge replenishes an aquifer.', 'Infiltrating rain adds water to underground storage.',
               'Pumping extracts groundwater from wells.', 'A bicycle has two wheels.', 'A neural network predicts language tokens.',
               'Water enters the aquifer through recharge.']
    started=time.perf_counter();rows=await embeddings(sentences);elapsed=time.perf_counter()-started
    def dot(a,b):return sum(x*y for x,y in zip(a,b))
    def norm(a):return math.sqrt(dot(a,a))
    def cosine(a,b):return dot(a,b)/(norm(a)*norm(b))
    query=rows[-1]
    data=[{'id':i,'text':sentences[i],'dimension':len(v),'norm':norm(v),'vector':v,
           'dot_to_query':dot(v,query),'cosine_to_query':cosine(v,query),
           'euclidean_to_query':math.sqrt(sum((x-y)**2 for x,y in zip(v,query)))} for i,v in enumerate(rows)]
    engine=create_async_engine(m['database_url'])
    comparisons=[]
    async with engine.begin() as connection:
        await connection.execute(text('CREATE TEMP TABLE academy_vector_math (id integer, label text, embedding vector(768)) ON COMMIT DROP'))
        for row in data:
            await connection.execute(text('INSERT INTO academy_vector_math VALUES (:id,:label,CAST(:vector AS vector))'),{'id':row['id'],'label':row['text'],'vector':json.dumps(row['vector'])})
        result=await connection.execute(text('SELECT id, vector_dims(embedding) AS dimensions, 1-(embedding <=> CAST(:q AS vector)) AS cosine, embedding <-> CAST(:q AS vector) AS euclidean, -(embedding <#> CAST(:q AS vector)) AS dot FROM academy_vector_math ORDER BY embedding <=> CAST(:q AS vector)'),{'q':json.dumps(query)})
        for row in result.mappings():
            py=data[row['id']];diff=abs(row['cosine']-py['cosine_to_query'])
            comparisons.append({**dict(row),'python_cosine':py['cosine_to_query'],'absolute_difference':diff,'passed':row['dimensions']==768 and diff<1e-6})
        plan=(await connection.execute(text('EXPLAIN SELECT id FROM academy_vector_math ORDER BY embedding <=> CAST(:q AS vector) LIMIT 3'),{'q':json.dumps(query)})).scalars().all()
    await engine.dispose()
    output={'executed_at':stamp(),'origin':'actual local model output; no illustrative vectors mixed in','model':EMBEDDING_MODEL,'elapsed_seconds':elapsed,'query':sentences[-1],
            'examples':data,'pgvector_comparison':comparisons,'all_comparisons_passed':all(r['passed'] for r in comparisons),'query_plan':list(plan),
            'illustrative_manual_example':{'a':[1,0],'b':[1,1],'dot':1,'norm_a':1,'norm_b':math.sqrt(2),'cosine':1/math.sqrt(2),'origin':'hand-authored illustrative vectors, not model output'}}
    save('embeddings.json',output)
    print(json.dumps({'embedding_dimensions':len(query),'sentences':len(sentences),'pgvector_comparisons_passed':output['all_comparisons_passed'],'seconds':elapsed}))
    if not output['all_comparisons_passed']:raise SystemExit('Vector comparison failed')

async def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('experiment',choices=['safe-api','embeddings','all']);args=parser.parse_args()
    m=json.loads(MANIFEST.read_text())
    if not m['database'].startswith('hydrolens_academy_'):raise SystemExit('Unsafe lab database name')
    if args.experiment in ('safe-api','all'):await safe_api(m)
    if args.experiment in ('embeddings','all'):await vectors(m)

if __name__=='__main__':asyncio.run(main())
