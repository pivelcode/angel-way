"""Utilidades compartidas por los scripts de C-05. No se ejecuta solo."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "media" / "manifest.json"
SCHEMA = ROOT / "docs" / "contratos" / "manifest.schema.json"
PLACEHOLDERS = ROOT / "media" / ".placeholders"


def load_manifest() -> dict:
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


def save_manifest(data: dict) -> None:
    """Escribe el manifiesto con el mismo formato que ya tiene (2 espacios)."""
    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def validate(data: dict) -> str | None:
    """Devuelve None si valida, el mensaje de error si no, o un aviso si falta jsonschema."""
    try:
        import jsonschema
    except ImportError:
        return "aviso: jsonschema no está instalado, no se validó el manifiesto"
    schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
    try:
        jsonschema.validate(data, schema)
    except jsonschema.ValidationError as e:
        return f"error: el manifiesto no valida: {e.message} en {list(e.absolute_path)}"
    return None


def seq_dir(pattern: str) -> Path:
    """'media/c1/t1/d/%03d.webp' -> ROOT/media/c1/t1/d"""
    return (ROOT / pattern).parent


def frame_files(pattern: str) -> list[Path]:
    d = seq_dir(pattern)
    suffix = Path(pattern).suffix
    if not d.is_dir():
        return []
    return sorted(p for p in d.iterdir() if p.suffix == suffix and p.stem.isdigit())


def mb(n: int) -> str:
    return f"{n / 1_000_000:.2f} MB"
