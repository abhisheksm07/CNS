"""Protocols package — exposes registry and loads all modules on import."""
from .registry import ProtocolModuleRegistry
from . import modules   # triggers self-registration of all 4 modules

__all__ = ["ProtocolModuleRegistry"]
