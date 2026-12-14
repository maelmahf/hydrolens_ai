"""Reset only the disposable SQLite database owned by the browser test suite."""
from pathlib import Path
root = Path(__file__).resolve().parents[2]
directory = root / '.hydrolens' / 'e2e'
directory.mkdir(parents=True, exist_ok=True)
for name in ['hydrolens.db', 'hydrolens.db-shm', 'hydrolens.db-wal']:
    (directory / name).unlink(missing_ok=True)
