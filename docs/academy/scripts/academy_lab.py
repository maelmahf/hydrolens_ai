#!/usr/bin/env python3
"""Prepare and serve an isolated HydroLens laboratory without stopping production.

Commands: prepare; api; web; status. No command deletes a database or stops services.
"""
import argparse
import getpass
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from uuid import uuid4

ROOT=Path(__file__).resolve().parents[3]
RUNTIME=ROOT/'.hydrolens/academy'
MANIFEST=RUNTIME/'runtime.json'
PYTHON=ROOT/'.venv/bin/python'

def load():
    if not MANIFEST.exists():raise SystemExit('Run prepare first.')
    result=json.loads(MANIFEST.read_text())
    if not result['database'].startswith('hydrolens_academy_'):
        raise SystemExit('Refusing an unexpected database name.')
    return result

def env_for(m):
    # Explicit overrides take precedence over the app's root .env loading.
    return dict(os.environ,DATABASE_URL=m['database_url'],DATA_DIR=str(RUNTIME/'data'),API_TOKEN='',
        CORS_ORIGINS='http://127.0.0.1:3011,http://localhost:3011',ALLOWED_HOSTS='127.0.0.1,localhost,testserver,backend')

def prepare():
    RUNTIME.mkdir(parents=True,exist_ok=True)
    if MANIFEST.exists():
        m=load()
    else:
        database='hydrolens_academy_'+uuid4().hex[:10]
        subprocess.run(['createdb',database],check=True)
        m={'database':database,'database_url':f'postgresql+asyncpg://{getpass.getuser()}@127.0.0.1:5432/{database}',
           'api_url':'http://127.0.0.1:8011','web_url':'http://127.0.0.1:3011','source_root':str(ROOT)}
        MANIFEST.write_text(json.dumps(m,indent=2));MANIFEST.chmod(0o600)
    subprocess.run([str(PYTHON),'-m','alembic','-c','backend/alembic.ini','upgrade','head'],cwd=ROOT,env=env_for(m),check=True)
    web=RUNTIME/'web';web.mkdir(exist_ok=True)
    for path in (ROOT/'frontend').iterdir():
        if path.name in {'node_modules','.next','test-results','playwright-report','next-env.d.ts'} or path.name.endswith('tsbuildinfo') or path.name.startswith('.env'):
            continue
        target=web/path.name
        if path.is_dir():shutil.copytree(path,target,dirs_exist_ok=True)
        elif path.is_file():shutil.copy2(path,target)
    modules=web/'node_modules'
    if not modules.exists():modules.symlink_to(ROOT/'frontend/node_modules',target_is_directory=True)
    # A private copied config changes only lab routing. Production source is untouched.
    config=(web/'next.config.ts').read_text()
    config=config.replace('process.env.BACKEND_URL ?? "http://127.0.0.1:8000"','process.env.BACKEND_URL ?? "http://127.0.0.1:8011"')
    (web/'next.config.ts').write_text(config)
    print(json.dumps({'database':m['database'],'api_url':m['api_url'],'web_url':m['web_url'],'manifest':str(MANIFEST),'production_modified':False},indent=2))

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('command',choices=['prepare','api','web','status']);args=p.parse_args()
    if args.command=='prepare':prepare();return
    m=load()
    if args.command=='api':
        os.chdir(ROOT);os.execve(str(PYTHON),[str(PYTHON),'-m','uvicorn','backend.app.main:app','--host','127.0.0.1','--port','8011','--log-level','warning'],env_for(m))
    if args.command=='web':
        os.chdir(RUNTIME/'web');environment=dict(os.environ,BACKEND_URL=m['api_url'],NEXT_TELEMETRY_DISABLED='1')
        os.execvpe('node',['node','node_modules/next/dist/bin/next','dev','--webpack','--hostname','127.0.0.1','--port','3011'],environment)
    if args.command=='status':
        import urllib.request
        output={'database':m['database']}
        for label,url in [('api',m['api_url']+'/ready'),('web',m['web_url']+'/observatory')]:
            try:
                with urllib.request.urlopen(url,timeout=5) as response:output[label]=response.status
            except OSError:output[label]='unavailable'
        print(json.dumps(output,indent=2))

if __name__=='__main__':main()
