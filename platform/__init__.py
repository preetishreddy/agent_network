# This local package is named 'platform', which shadows the Python stdlib module
# of the same name. We load the stdlib module by file path and re-export its
# public API so third-party packages (langsmith, zstandard, etc.) continue to work.
import importlib.util as _util
import sys as _sys

# Find the stdlib platform.py by scanning sys.path entries that are NOT this package.
_this_dir = __path__[0]  # directory of this package

def _load_stdlib_platform():
    import pathlib as _pathlib
    for _entry in _sys.path:
        _candidate = _pathlib.Path(_entry) / "platform.py"
        if _candidate.is_file():
            _spec = _util.spec_from_file_location("_stdlib_platform", str(_candidate))
            _mod = _util.module_from_spec(_spec)
            _spec.loader.exec_module(_mod)
            return _mod
    raise ImportError("Could not find stdlib platform.py")

_stdlib = _load_stdlib_platform()

# Re-export everything so callers of 'import platform' get the stdlib behaviour.
from typing import TYPE_CHECKING as _TC
import types as _types

# Copy all public attributes into this module's namespace.
for _name in dir(_stdlib):
    if not _name.startswith("__"):
        globals()[_name] = getattr(_stdlib, _name)
