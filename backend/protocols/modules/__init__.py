"""Protocol Execution Modules — each module self-registers on import."""
from .bb84 import BB84ProtocolModule
from .b92  import B92ProtocolModule
from .e91  import E91ProtocolModule
from .sixstate import SixStateProtocolModule

from protocols.registry import ProtocolModuleRegistry

ProtocolModuleRegistry.register(BB84ProtocolModule)
ProtocolModuleRegistry.register(B92ProtocolModule)
ProtocolModuleRegistry.register(E91ProtocolModule)
ProtocolModuleRegistry.register(SixStateProtocolModule)

__all__ = [
    "BB84ProtocolModule",
    "B92ProtocolModule",
    "E91ProtocolModule",
    "SixStateProtocolModule",
]
