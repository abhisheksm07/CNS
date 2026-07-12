"""
Protocol Validator — Phase 2 of the Protocol Execution Framework.

Validates a Protocol Execution Module before it is allowed to execute.
Called automatically by ExecutionEngine.run() and ProtocolModuleRegistry.register().
"""
from __future__ import annotations
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .base import QuantumProtocolModule


class ProtocolValidationError(Exception):
    """Raised when a protocol module fails pre-execution validation."""
    def __init__(self, errors: list[str]) -> None:
        self.errors = errors
        super().__init__(f"Protocol validation failed:\n" + "\n".join(f"  - {e}" for e in errors))


class ProtocolValidator:
    """
    Validates that a Protocol Execution Module:
    1. Has all required specification fields.
    2. Implements all required lifecycle hooks.
    3. Declares a valid spec ID.
    """

    REQUIRED_SPEC_FIELDS = [
        "id",
        "name",
        "basis_count",
        "state_count",
        "qber_threshold",
        "discard_policy",
        "supported_attacks",
        "security_properties",
    ]

    REQUIRED_LIFECYCLE_HOOKS = [
        "prepare",
        "generate_key",
        "encode",
        "transmit",
        "attack",
        "verify",
        "calculate_metrics",
        "generate_explanation",
    ]

    REQUIRED_SECURITY_PROPERTY_KEYS = [
        "passive_attack_resistance",
        "noise_tolerance",
        "basis_complexity",
        "key_efficiency",
        "educational_complexity",
    ]

    @classmethod
    def validate(cls, module: "QuantumProtocolModule") -> list[str]:
        """
        Returns a list of validation error strings.
        An empty list means the module is valid.
        """
        errors: list[str] = []

        # 1. Check spec_id is declared
        if not getattr(module, "_spec_id", ""):
            errors.append("Module must declare class variable '_spec_id'")

        # 2. Check required spec fields
        spec = getattr(module, "spec", {})
        for field in cls.REQUIRED_SPEC_FIELDS:
            if field not in spec:
                errors.append(f"Specification missing required field: '{field}'")

        # 3. Check security_properties sub-fields
        security_props = spec.get("security_properties", {})
        for key in cls.REQUIRED_SECURITY_PROPERTY_KEYS:
            if key not in security_props:
                errors.append(f"security_properties missing key: '{key}'")

        # 4. Check all lifecycle hooks are implemented (not just inherited as abstract)
        for hook in cls.REQUIRED_LIFECYCLE_HOOKS:
            method = getattr(module, hook, None)
            if method is None or not callable(method):
                errors.append(f"Missing lifecycle hook: '{hook}'")

        # 5. Check supported_attacks is non-empty list
        attacks = spec.get("supported_attacks", [])
        if not isinstance(attacks, list) or len(attacks) == 0:
            errors.append("'supported_attacks' must be a non-empty list")

        return errors

    @classmethod
    def validate_or_raise(cls, module: "QuantumProtocolModule") -> None:
        """Validate and raise ProtocolValidationError if any errors found."""
        errors = cls.validate(module)
        if errors:
            raise ProtocolValidationError(errors)
