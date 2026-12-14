"""Page-preserving bounded extraction; never interprets document instructions."""

from io import BytesIO
from pathlib import PurePath
import re
from pypdf import PdfReader
from ..settings import MAX_UPLOAD_BYTES, MAX_CHUNKS


class ParserBusy(Exception):
    pass


class InvalidDocument(ValueError):
    pass


def extract(data: bytes, filename: str) -> tuple[str, list[tuple[int, str]], dict]:
    if not data or len(data) > MAX_UPLOAD_BYTES:
        raise InvalidDocument("File must be nonempty and at most 8 MiB.")
    name = PurePath(filename.replace("\\", "/")).name[:200]
    extension = name.rsplit(".", 1)[-1].lower()
    metadata = {}
    if extension == "pdf":
        if not data.startswith(b"%PDF-"):
            raise InvalidDocument("PDF signature does not match filename.")
        try:
            reader = PdfReader(BytesIO(data), strict=True)
            if reader.is_encrypted:
                raise InvalidDocument("Encrypted PDFs are not supported.")
            if len(reader.pages) > 80:
                raise InvalidDocument("Maximum 80 pages per document.")
            metadata = {
                "title": str((reader.metadata or {}).get("/Title", ""))[:300],
                "author": str((reader.metadata or {}).get("/Author", ""))[:300],
                "page_count": len(reader.pages),
                "verification": "embedded metadata, not independently verified",
            }
            pages = []
            total = 0
            for i, page in enumerate(reader.pages):
                text = page.extract_text() or ""
                total += len(text)
                if total > 250_000:
                    raise InvalidDocument("Extracted text exceeds 250,000 characters.")
                pages.append((i + 1, text))
        except InvalidDocument:
            raise
        except Exception as exc:
            raise InvalidDocument("PDF cannot be safely parsed.") from exc
    elif extension == "txt":
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError as exc:
            raise InvalidDocument("TXT must be UTF-8.") from exc
        if "\x00" in text or len(text) > 250_000:
            raise InvalidDocument("Invalid or oversized text content.")
        pages = [(1, text)]
    else:
        raise InvalidDocument("Only PDF and UTF-8 TXT are supported.")
    chunks = []
    for page, text in pages:
        text = re.sub(r"\s+", " ", text).strip()
        for start in range(0, len(text), 850):
            part = text[start : start + 1000].strip()
            if part:
                chunks.append((page, part))
    if not chunks:
        raise InvalidDocument(
            "No extractable text; scanned PDFs require OCR outside this MVP."
        )
    if len(chunks) > MAX_CHUNKS:
        raise InvalidDocument(f"Maximum {MAX_CHUNKS} chunks; split the document.")
    return name, chunks, metadata


async def extract_async(data: bytes, filename: str):
    """Kill timed-out parsing rather than leave an unbounded extraction thread alive."""
    import asyncio
    import json
    import sys

    try:
        await asyncio.wait_for(PARSER_LIMIT.acquire(), timeout=5)
    except TimeoutError as exc:
        raise ParserBusy("Document parser busy; retry shortly") from exc
    try:
        process = await asyncio.create_subprocess_exec(
            sys.executable,
            "-m",
            "backend.app.rag.parse_worker",
            filename,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
        )
        try:
            stdout, _ = await asyncio.wait_for(process.communicate(data), timeout=20)
        except BaseException:
            if process.returncode is None:
                process.kill()
            await process.wait()
            raise
    finally:
        PARSER_LIMIT.release()
    try:
        result = json.loads(stdout)
        if process.returncode or "error" in result:
            raise InvalidDocument(result.get("error", "Parser rejected this document."))
        return result["result"]
    except (ValueError, KeyError) as exc:
        raise InvalidDocument("Parser rejected this document.") from exc


import asyncio

PARSER_LIMIT = asyncio.Semaphore(1)
