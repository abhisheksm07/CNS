"""
Protocol Module Registry — auto-discovers and registers all execution modules.
"""
from __future__ import annotations
import importlib
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .base import QuantumProtocolModule


class ProtocolModuleRegistry:
    _registry: dict[str, type["QuantumProtocolModule"]] = {}

    @classmethod
    def register(cls, module_class: type["QuantumProtocolModule"]) -> None:
        from protocols.specifications import SpecificationLoader
        from protocols.validator import ProtocolValidator, ProtocolValidationError

        spec_id = getattr(module_class, "_spec_id", "")
        if not spec_id:
            raise ValueError(f"Cannot register {module_class.__name__}: '_spec_id' not set")

        spec     = SpecificationLoader.load(spec_id)
        instance = module_class(spec)
        errors   = ProtocolValidator.validate(instance)
        if errors:
            raise ProtocolValidationError(errors)

        cls._registry[spec_id] = module_class
        print(f"[PEF] Registered protocol module: {spec['name']} ({spec_id})")

    @classmethod
    def get(cls, protocol_id: str) -> type["QuantumProtocolModule"]:
        if protocol_id not in cls._registry:
            raise KeyError(
                f"Protocol '{protocol_id}' is not registered. "
                f"Available: {list(cls._registry.keys())}"
            )
        return cls._registry[protocol_id]

    @classmethod
    def list_all(cls) -> list[dict]:
        from protocols.specifications import SpecificationLoader
        return [SpecificationLoader.load(pid) for pid in sorted(cls._registry.keys())]

    @classmethod
    def list_ids(cls) -> list[str]:
        return sorted(cls._registry.keys())

    @classmethod
    def autodiscover(cls) -> None:
        modules_dir = Path(__file__).parent / "modules"
        for path in sorted(modules_dir.glob("*.py")):
            if path.name.startswith("_"):
                continue
            module_name = f"protocols.modules.{path.stem}"
            importlib.import_module(module_name)
