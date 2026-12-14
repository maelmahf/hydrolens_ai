#!/usr/bin/env python3
"""Small sequential benchmark of already-installed model, with sampled process CPU/RSS.

No downloads; no service stops. Samples are approximate and do not measure Metal GPU busy%.
"""
import json
from pathlib import Path
import subprocess
import sys
import threading
import time
import psutil

ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'docs/academy/results'

def main():
    results=[]
    for context in [1024,2048]:
        samples=[];stop=threading.Event()
        def monitor():
            tracked={}
            while not stop.is_set():
                for p in psutil.process_iter(['pid','name']):
                    if 'ollama' in (p.info['name'] or '').lower():
                        tracked.setdefault(p.pid,p)
                cpu=0;rss=0;count=0
                for pid,p in list(tracked.items()):
                    try:cpu+=p.cpu_percent();rss+=p.memory_info().rss;count+=1
                    except psutil.Error:tracked.pop(pid,None)
                samples.append({'elapsed_monotonic':time.monotonic(),'ollama_process_count':count,'cpu_percent_sum':cpu,'rss_bytes_sum':rss})
                stop.wait(.25)
        thread=threading.Thread(target=monitor,daemon=True);thread.start()
        file=ROOT/f'.hydrolens/academy/benchmark-{context}.json'
        try:
            subprocess.run([sys.executable,str(ROOT/'scripts/benchmark_ollama.py'),'--models','qwen2.5:1.5b','--context',str(context),'--tokens','32','--warmup','0','--runs','1','--out',str(file)],cwd=ROOT,check=True)
        finally:stop.set();thread.join(timeout=2)
        run=json.loads(file.read_text());run['process_samples']=samples;run['sampled_peak_process_rss_sum']=max((s['rss_bytes_sum'] for s in samples),default=None);run['sampled_max_cpu_percent_sum']=max((s['cpu_percent_sum'] for s in samples),default=None)
        results.append(run)
    output={'origin':'actual small native benchmark; same installed model; context length is the changed variable','runs':results,
            'limitations':['One cold/warm pair per context cannot establish a statistically significant improvement.','CPU sum can exceed100% across cores. RSS sums can count shared pages and are not total system memory.','250ms sampling is not a continuous peak. Metal GPU utilization percentage was not measured; API/ps memory residency is distinct.']}
    OUT.mkdir(parents=True,exist_ok=True);(OUT/'benchmark-current.json').write_text(json.dumps(output,indent=2))
    print(json.dumps([{'context':r['settings']['context'],'cold_s':r['models'][0]['cold']['wall_latency_seconds'],'warm_s':r['models'][0]['runs'][0]['wall_latency_seconds'],'warm_tps':r['models'][0]['runs'][0]['tokens_per_second']} for r in results],indent=2))

if __name__=='__main__':main()
