"""Validate project skill structure; uses the same YAML parser as the creator tool."""

from pathlib import Path
import re
import yaml

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = {
    "architect",
    "frontend",
    "backend",
    "rag-engineer",
    "gis-engineer",
    "scientific-validator",
    "devops",
    "hpc",
    "qa",
    "mobile",
    "demo",
}


def validate():
    skills = ROOT / ".agents/skills"
    found = {p.name.removeprefix("hydrolens-") for p in skills.iterdir() if p.is_dir()}
    assert found == EXPECTED, f"Unexpected skills: {found ^ EXPECTED}"
    for folder in sorted(skills.iterdir()):
        text = (folder / "SKILL.md").read_text()
        parts = text.split("---", 2)
        assert len(parts) == 3 and parts[0] == "", f"{folder}: missing frontmatter"
        metadata = yaml.safe_load(parts[1])
        assert metadata["name"] == folder.name
        assert re.fullmatch(r"[a-z0-9-]{1,64}", metadata["name"])
        assert (
            isinstance(metadata["description"], str) and metadata["description"].strip()
        )
        for section in [
            "Activation",
            "Implementation",
            "Validation",
            "Acceptance criteria",
        ]:
            assert f"## {section}" in parts[2], f"{folder}: missing {section}"
        assert "```bash" in parts[2], f"{folder}: missing validation commands"
        assert "[TODO" not in text, f"{folder}: unfinished scaffold"
        print(f"PASS {folder.name}")
    print(f"{len(EXPECTED)} skill structures validated")


if __name__ == "__main__":
    validate()
