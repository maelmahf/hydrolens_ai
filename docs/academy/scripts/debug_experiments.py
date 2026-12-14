#!/usr/bin/env python3
"""One-variable teaching experiments, isolated records and already-installed models only."""
import asyncio,json,os,re,sys
from datetime import datetime,timezone
from pathlib import Path
import httpx
from pypdf import PdfReader

ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT))
OUT=ROOT/'docs/academy/results'

async def main():
    m=json.loads((ROOT/'.hydrolens/academy/runtime.json').read_text());os.environ['DATABASE_URL']=m['database_url']
    os.environ['DATA_DIR']=str(ROOT/'.hydrolens/academy/data')
    from backend.app.rag.ollama import embeddings
    from sqlalchemy import text
    from sqlalchemy.ext.asyncio import create_async_engine
    pages=[' '.join(p.extract_text().split()) for p in PdfReader(ROOT/'docs/academy/fixtures/test-aquifer.pdf').pages]
    needles=['annual recharge of 60 mm','annual pumping is 75 mm','10 mm','15 mm','TEST-01','TEST-02','TEST-03']
    def windows(size,overlap):
        rows=[{'page':i+1,'text':p[start:start+size]} for i,p in enumerate(pages) for start in range(0,len(p),size-overlap)]
        return {'chunk_size':size,'overlap':overlap,'chunks':len(rows),'fact_substrings_present':{n:any(n.lower() in r['text'].lower() for r in rows) for n in needles}}
    output={'executed_at':datetime.now(timezone.utc).isoformat(),'origin':'actual calculations on original synthetic PDF; alternative windowing is NOT production configuration',
            'size_series_fixed_overlap32':[windows(n,32) for n in [64,128,256]],'overlap_series_fixed_size128':[windows(128,n) for n in [0,32,64]]}
    async with httpx.AsyncClient(base_url=m['api_url'],timeout=180) as client:
        docs=(await client.get('/api/documents')).json();doc=next(d for d in docs if d['filename']=='test-aquifer.pdf')
        question='What is the annual recharge of the fictional aquifer?'
        output['topk_series']=[]
        for k in [1,3]:
            r=await client.post('/api/tools',json={'name':'search_scientific_documents','question':question,'document_id':doc['id'],'top_k':k});r.raise_for_status()
            output['topk_series'].append({'top_k':k,'question':question,'results':r.json()['result']})
    vector=(await embeddings([question]))[0];engine=create_async_engine(m['database_url'])
    async with engine.connect() as connection:
        rows=(await connection.execute(text('SELECT id,page,1-(embedding <=> CAST(:q AS vector)) AS cosine FROM chunks WHERE document_id=:doc ORDER BY embedding <=> CAST(:q AS vector)'),{'q':json.dumps(vector),'doc':doc['id']})).mappings().all()
    await engine.dispose()
    output['threshold_series']=[{'cosine_floor':floor,'retained_pages':[r['page'] for r in rows if r['cosine']>=floor]} for floor in [.2,.35,.6,.9]]
    output['threshold_note']='Measured cosine post-filter on all3 stored fixture chunks. Production additionally fuses lexical ranks and applies metadata/answerability rules.'
    output['temperature_series']=[]
    prompt='Using only this SYNTHETIC fact: fictional aquifer annual recharge is 60 mm. State that recharge with units in one sentence. Do not add other facts.'
    async with httpx.AsyncClient(base_url='http://127.0.0.1:11434',timeout=120) as client:
        for temperature in [0,.7]:
            r=await client.post('/api/generate',json={'model':'qwen2.5:1.5b','prompt':prompt,'stream':False,'keep_alive':0,'options':{'temperature':temperature,'seed':42,'num_ctx':1024,'num_predict':32}});r.raise_for_status();data=r.json()
            output['temperature_series'].append({'temperature':temperature,'seed':42,'context':1024,'prompt':prompt,'actual_response':data.get('response'),'tokens':data.get('eval_count'),'duration_ns':data.get('total_duration')})
        missing=await client.post('/api/embed',json={'model':'hydrolens-academy-intentionally-missing-model','input':'harmless synthetic test','keep_alive':0})
        output['missing_model_probe']={'status':missing.status_code,'passed':missing.status_code==404,'action':'invalid request only; no installed models removed and no service stopped'}
    output['not_executed']=['Changing embedding model requires another installed embedding model; no new model downloaded.','Ollama/PostgreSQL service stops, memory exhaustion, actual GPU/cluster experiments require separate permission/capability.']
    (OUT/'debug-experiments.json').write_text(json.dumps(output,indent=2))
    print(json.dumps({'window_runs':6,'topk_runs':2,'thresholds':4,'temperature_runs':2,'missing_model_status':missing.status_code}))

if __name__=='__main__':asyncio.run(main())
