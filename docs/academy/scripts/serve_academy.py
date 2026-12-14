#!/usr/bin/env python3
"""Loopback-only academy/source server with private paths denied. No write methods."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote,urlsplit

ROOT=Path(__file__).resolve().parents[3]
PUBLIC_DIRS={'docs','backend','frontend','scripts','infrastructure'}
EXCLUDED={'node_modules','__pycache__','test-results','playwright-report'}
PUBLIC_ROOT={'README.md','AGENTS.md','docker-compose.yml','.env.example'}

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
    def do_GET(self):
        url=urlsplit(self.path)
        if url.path=='/':
            self.send_response(302);self.send_header('Location','/docs/academy/interactive/');self.end_headers();return
        path=(ROOT/unquote(url.path).lstrip('/')).resolve()
        try:relative=path.relative_to(ROOT)
        except ValueError:self.send_error(403);return
        parts=relative.parts
        is_public_example=str(relative)=='.env.example'
        if (not parts or any(p.startswith('.') or p in EXCLUDED for p in parts)) and not is_public_example:
            self.send_error(403);return
        if parts[0] not in PUBLIC_DIRS and str(relative) not in PUBLIC_ROOT:
            self.send_error(403);return
        if path.is_dir() and path!=ROOT/'docs/academy/interactive':
            self.send_error(403,'Directory listings disabled');return
        super().do_GET()
    def do_HEAD(self):
        # A HEAD uses the same access policy; GET is sufficient for local learning checks.
        self.send_error(405,'Use GET')
    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self' data:; img-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'")
        super().end_headers()

if __name__=='__main__':
    print('Academy: http://127.0.0.1:4173/docs/academy/interactive/ (private paths denied)',flush=True)
    ThreadingHTTPServer(('127.0.0.1',4173),Handler).serve_forever()
