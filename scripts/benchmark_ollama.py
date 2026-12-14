#!/usr/bin/env python3
"""Measure sequential local Ollama runs; requires an already running Ollama server.

Uses only the Python standard library. Never fabricates measurements. Model residency
is sampled from /api/ps; it is not total server RSS or a guaranteed continuous peak.
"""
from __future__ import annotations

import argparse
import json
import os
import platform
import subprocess
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse


def request_json(base: str, path: str, data: dict | None = None) -> dict:
    request = urllib.request.Request(
        base.rstrip('/') + path,
        data=json.dumps(data).encode() if data is not None else None,
        headers={'Content-Type': 'application/json'},
    )
    with urllib.request.urlopen(request, timeout=180) as response:
        result = json.load(response)
    if 'error' in result:
        raise RuntimeError(result['error'])
    return result


def sample_residency(base: str, model: str, stop: threading.Event, samples: list) -> None:
    while not stop.is_set():
        try:
            for item in request_json(base, '/api/ps').get('models', []):
                if item.get('name') == model or item.get('model') == model:
                    samples.append({'sampled_at_seconds': time.monotonic(),
                                    'size_bytes': item.get('size'),
                                    'size_vram_bytes': item.get('size_vram')})
        except (OSError, ValueError, RuntimeError):
            pass  # Sampling failure cannot be represented as zero memory use.
        stop.wait(0.25)


def run_once(base: str, model: str, prompt: str, context: int, tokens: int, seed: int) -> dict:
    body = {'model': model, 'prompt': prompt, 'stream': True, 'keep_alive': '2m',
            'options': {'temperature': 0, 'seed': seed, 'num_ctx': context, 'num_predict': tokens}}
    request = urllib.request.Request(base.rstrip('/') + '/api/generate',
                                     data=json.dumps(body).encode(),
                                     headers={'Content-Type': 'application/json'})
    samples: list[dict] = []
    stop = threading.Event()
    monitor = threading.Thread(target=sample_residency, args=(base, model, stop, samples), daemon=True)
    monitor.start()
    started = time.monotonic()
    first_token = None
    final = None
    text = []
    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            for line in response:
                if not line.strip():
                    continue
                item = json.loads(line)
                if 'error' in item:
                    raise RuntimeError(item['error'])
                if item.get('response'):
                    if first_token is None:
                        first_token = time.monotonic() - started
                    text.append(item['response'])
                if item.get('done'):
                    final = item
        if final is None:
            raise RuntimeError('Ollama stream ended without a final statistics record')
    finally:
        elapsed = time.monotonic() - started
        stop.set()
        monitor.join(timeout=1)
    duration = final.get('eval_duration')
    count = final.get('eval_count')
    return {'wall_latency_seconds': elapsed, 'time_to_first_token_seconds': first_token,
            'tokens_per_second': count / (duration / 1e9) if count is not None and duration else None,
            'output_tokens': count, 'prompt_tokens': final.get('prompt_eval_count'),
            'load_duration_seconds': final['load_duration'] / 1e9 if isinstance(final.get('load_duration'), (int, float)) else None,
            'server_total_duration_seconds': final['total_duration'] / 1e9 if isinstance(final.get('total_duration'), (int, float)) else None,
            'sampled_peak_model_size_bytes': max((s['size_bytes'] for s in samples if s['size_bytes'] is not None), default=None),
            'sampled_peak_model_vram_bytes': max((s['size_vram_bytes'] for s in samples if s['size_vram_bytes'] is not None), default=None),
            'memory_sample_count': len(samples), 'output_text': ''.join(text)}


def client_memory_bytes() -> int | None:
    try:
        if platform.system() == 'Darwin':
            return int(subprocess.check_output(['sysctl', '-n', 'hw.memsize'], text=True).strip())
        return os.sysconf('SC_PHYS_PAGES') * os.sysconf('SC_PAGE_SIZE')
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default=os.getenv('OLLAMA_URL', 'http://127.0.0.1:11434'))
    parser.add_argument('--models', nargs='+', default=[os.getenv('OLLAMA_MODEL', 'qwen2.5:1.5b')])
    parser.add_argument('--runs', type=int, default=2)
    parser.add_argument('--warmup', type=int, default=1)
    parser.add_argument('--context', type=int, default=2048)
    parser.add_argument('--tokens', type=int, default=128)
    parser.add_argument('--seed', type=int, default=42)
    parser.add_argument('--prompt', default='Explain groundwater recharge in three concise sentences. Do not invent measurements or citations.')
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    if not (1 <= args.runs <= 20 and 0 <= args.warmup <= 5 and 128 <= args.context <= 32768 and 1 <= args.tokens <= 4096):
        parser.error('runs 1..20, warmup 0..5, context 128..32768 and tokens 1..4096 required')
    url = urlparse(args.url)
    if url.scheme not in {'http', 'https'} or not url.hostname or url.username or url.password:
        parser.error('--url must be an HTTP(S) Ollama address without embedded credentials')
    report = {'created_at': datetime.now(timezone.utc).isoformat(),
              'client_hardware': {'system': platform.system(), 'machine': platform.machine(), 'python': platform.python_version(),
                                  'cpu_count': os.cpu_count(), 'total_memory_bytes': client_memory_bytes()},
              'settings': {'context': args.context, 'max_output_tokens': args.tokens, 'seed': args.seed,
                           'temperature': 0, 'prompt': args.prompt, 'runs': args.runs, 'warmup': args.warmup},
              'limitations': ['Client hardware may differ from the Ollama server.',
                             'Model residency sampled at 250 ms is not full host/GPU process memory or a guaranteed continuous peak.',
                             'This performance benchmark does not establish groundedness or scientific answer correctness.'],
              'models': []}
    failed = False
    for model in args.models:
        entry = {'model': model, 'runs': []}
        report['models'].append(entry)
        try:
            tags = request_json(args.url, '/api/tags').get('models', [])
            tag = next((t for t in tags if t.get('name') == model or t.get('model') == model), {})
            if not tag:
                raise RuntimeError(f'Model {model} not installed; pull it explicitly before benchmarking')
            entry['digest'] = tag.get('digest')
            entry['details'] = request_json(args.url, '/api/show', {'model': model}).get('details', {})
            # Unload before cold run; subsequent runs are explicitly warm. Never load different large models together.
            request_json(args.url, '/api/generate', {'model': model, 'keep_alive': 0, 'stream': False})
            cold = run_once(args.url, model, args.prompt, args.context, args.tokens, args.seed)
            entry['cold'] = cold
            for _ in range(args.warmup):
                run_once(args.url, model, args.prompt, args.context, args.tokens, args.seed)
            for _ in range(args.runs):
                entry['runs'].append(run_once(args.url, model, args.prompt, args.context, args.tokens, args.seed))
        except (OSError, ValueError, RuntimeError, StopIteration) as error:
            failed = True
            entry['error'] = str(error)
        finally:
            try:
                request_json(args.url, '/api/generate', {'model': model, 'keep_alive': 0, 'stream': False})
            except (OSError, ValueError, RuntimeError):
                pass
    result = json.dumps(report, indent=2, ensure_ascii=False)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(result + '\n')
    else:
        print(result)
    return 1 if failed else 0


if __name__ == '__main__':
    raise SystemExit(main())
