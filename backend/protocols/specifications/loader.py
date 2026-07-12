"""
Specification Loader — Phase 1 of the Protocol Execution Framework.

Loads protocol specification JSON files. All protocol constants (thresholds,
basis counts, discard policies) are read from these files by the Execution Engine
and passed to Protocol Execution Modules. No constants are hardcoded in Python.
"""
import json
from pathlib import Path

_SPEC_DIR = Path(__file__).parent


class SpecificationLoader:
    """Loads and caches protocol specification JSON files."""

    _cache: dict[str, dict] = {}

    @classmethod
    def load(cls, protocol_id: str) -> dict:
        """
        Load the specification for a given protocol_id.
        Raises FileNotFoundError if the spec does not exist.
        """
        if protocol_id not in cls._cache:
            path = _SPEC_DIR / f"{protocol_id}.json"
            if not path.exists():
                raise FileNotFoundError(
                    f"No specification found for protocol '{protocol_id}'. "
                    f"Expected file: {path}"
                )
            cls._cache[protocol_id] = json.loads(path.read_text(encoding="utf-8"))
        return cls._cache[protocol_id]

    @classmethod
    def load_all(cls) -> list[dict]:
        """Load all specification files present in the specifications directory."""
        specs = []
        for path in sorted(_SPEC_DIR.glob("*.json")):
            protocol_id = path.stem
            specs.append(cls.load(protocol_id))
        return specs

    @classmethod
    def list_ids(cls) -> list[str]:
        """Return a list of all registered protocol IDs (based on JSON files present)."""
        return sorted(p.stem for p in _SPEC_DIR.glob("*.json"))

    @classmethod
    def clear_cache(cls) -> None:
        """Clear the in-memory cache. Useful for testing."""
        cls._cache.clear()
