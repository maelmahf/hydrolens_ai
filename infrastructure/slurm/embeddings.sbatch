#!/usr/bin/env bash
#SBATCH --job-name=hydrolens-embed
#SBATCH --cpus-per-task=4
#SBATCH --mem=8G
#SBATCH --time=00:30:00
#SBATCH --output=slurm-%x-%j.out
# EXAMPLE ONLY: not submitted to a cluster. Set account/partition via sbatch flags.
set -euo pipefail
: "${INPUT_JSONL:?Set INPUT_JSONL to UTF-8 records with id and text}"
: "${OUTPUT_JSONL:?Set OUTPUT_JSONL to a new output path}"
: "${OLLAMA_URL:=http://127.0.0.1:11434}"
: "${EMBEDDING_MODEL:=embeddinggemma:300m-qat-q4_0}"
export OLLAMA_URL EMBEDDING_MODEL
# Start/configure a permitted Ollama service inside this allocation before using this example.
python3 - "$INPUT_JSONL" "$OUTPUT_JSONL" <<'PY'
import json, os, sys, urllib.request
from pathlib import Path
source, target = map(Path, sys.argv[1:])
with source.open() as rows, target.open('x') as output:
    for line in rows:
        record = json.loads(line)
        text = record['text']
        if not isinstance(text, str) or not text.strip() or len(text) > 32000:
            raise ValueError('Each text must contain 1..32000 characters')
        request = urllib.request.Request(os.environ['OLLAMA_URL'].rstrip('/') + '/api/embed',
            data=json.dumps({'model': os.environ['EMBEDDING_MODEL'], 'input': text, 'keep_alive': 0}).encode(),
            headers={'Content-Type':'application/json'})
        with urllib.request.urlopen(request, timeout=180) as response:
            payload = json.load(response)
        output.write(json.dumps({'id': record['id'], 'embedding': payload['embeddings'][0],
                                 'model': os.environ['EMBEDDING_MODEL']}) + '\n')
PY
