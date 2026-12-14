#!/usr/bin/env python3
"""Bundle local teaching chapters and rendered SVGs; no runtime CDN/network required."""
import json
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parents[3]
ACADEMY=ROOT/'docs/academy'

def main():
    chapters=[]
    for folder,prefix,group in [('visual-atlas','atlas','Visual atlas'),('labs','lab','Practical labs')]:
        for file in sorted((ACADEMY/folder).glob('*.md')):
            if file.name=='README.md':continue
            content=file.read_text();title=re.search(r'^#\s+(.+)',content,re.M)
            chapters.append({'id':prefix+'-'+file.stem,'title':title.group(1) if title else file.stem,'group':group,
                'path':file.name,'filename':file.name,'base':f'../{folder}/','content':content})
    manifest=json.loads((ACADEMY/'visual-atlas/diagrams.json').read_text())
    entries=manifest['diagrams'] if isinstance(manifest,dict) else manifest
    diagrams={}
    for entry in entries:
        source=ACADEMY/'visual-atlas'/entry['svg_path']
        svg=source.read_text()
        diagrams[entry['file']+':'+str(entry['diagram_index']-1)]={**entry,'svg':svg}
    results={}
    for key,file in [('embeddings','embeddings.json'),('benchmark','../../evaluation/ollama-benchmark.json')]:
        path=ACADEMY/'results'/file
        if path.exists():results[key]=json.loads(path.read_text())
    output={'chapters':chapters,'diagrams':diagrams,'results':results}
    path=ACADEMY/'interactive/data.js'
    path.write_text('window.ACADEMY_DATA='+json.dumps(output,ensure_ascii=False).replace('</','<\\/')+';\n')
    print(f'Bundled {len(chapters)} chapters and {len(entries)} local SVG diagrams into {path.relative_to(ROOT)}')

if __name__=='__main__':main()
