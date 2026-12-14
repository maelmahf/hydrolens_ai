"""Environment configuration; no inference or network side effects on import."""

import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env", override=False)
DATA_DIR = Path(os.getenv("DATA_DIR", str(ROOT / ".hydrolens")))
DATA_DIR.mkdir(parents=True, exist_ok=True)
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite+aiosqlite:///{DATA_DIR}/hydrolens.db")
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:1.5b")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "embeddinggemma:300m-qat-q4_0")
API_TOKEN = os.getenv("API_TOKEN", "")
EMBEDDING_DIM = 768
MAX_UPLOAD_BYTES = 8 * 1024 * 1024
MAX_CHUNKS = 200
