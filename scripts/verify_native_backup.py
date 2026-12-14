#!/usr/bin/env python3
"""Exercise native PostgreSQL dump/restore in a newly created disposable DB.

Uses libpq PG* environment variables (PGDATABASE required). Never overwrites the
active database. Temporary restore database name is generated internally.
"""

import os
from pathlib import Path
import subprocess
import tempfile
from uuid import uuid4


def run(*args, **kwargs):
    binary = (
        Path(os.environ.get("PG_BIN_DIR", "")) / args[0]
        if os.environ.get("PG_BIN_DIR")
        else args[0]
    )
    return subprocess.run(
        (str(binary), *args[1:]), check=True, text=True, capture_output=True, **kwargs
    )


def main():
    source = os.getenv("PGDATABASE")
    if not source:
        raise SystemExit("Set PGDATABASE to an authorized HydroLens database first.")
    target = "hydrolens_restore_check_" + uuid4().hex
    created = False
    with tempfile.TemporaryDirectory(prefix="hydrolens-backup-") as directory:
        dump = Path(directory) / "database.dump"
        run(
            "pg_dump",
            "--dbname",
            source,
            "--format=custom",
            "--no-owner",
            "--no-acl",
            "--file",
            str(dump),
        )
        try:
            run("createdb", target)
            created = True
            run(
                "pg_restore",
                "--no-owner",
                "--no-acl",
                "--exit-on-error",
                "--dbname",
                target,
                str(dump),
            )
            query = "SELECT count(*) FROM documents; SELECT count(*) FROM chunks; SELECT version_num FROM alembic_version;"
            original = run("psql", "--dbname", source, "-Atc", query).stdout
            restored = run("psql", "--dbname", target, "-Atc", query).stdout
            if original != restored:
                raise SystemExit(
                    "Restored row counts/revision differ; do not trust the backup."
                )
            print(
                "Native dump/restore passed: document/chunk counts and migration revision match."
            )
            print(restored.strip())
        finally:
            if created:
                run("dropdb", "--if-exists", target)


if __name__ == "__main__":
    main()
