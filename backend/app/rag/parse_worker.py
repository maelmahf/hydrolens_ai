"""Private bounded parser subprocess. Never accepts an output path or runs shell code."""

import json
import sys
from .ingest import extract, InvalidDocument
from ..settings import MAX_UPLOAD_BYTES

if __name__ == "__main__":
    # Linux containers get an address-space ceiling; macOS still has a hard kill timeout.
    if sys.platform.startswith("linux"):
        import resource

        resource.setrlimit(resource.RLIMIT_AS, (768 * 1024 * 1024, 768 * 1024 * 1024))
    try:
        result = extract(sys.stdin.buffer.read(MAX_UPLOAD_BYTES + 1), sys.argv[1])
        print(json.dumps({"result": result}, ensure_ascii=False))
    except (InvalidDocument, MemoryError) as exc:
        print(json.dumps({"error": str(exc) or "Parser resource limit exceeded"}))
        raise SystemExit(2)
