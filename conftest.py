import sys
import pathlib

# Ensure the worktree root is first in sys.path so our local 'platform' package
# takes precedence over the stdlib 'platform' module.
ROOT = str(pathlib.Path(__file__).parent)
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)
elif sys.path[0] != ROOT:
    sys.path.remove(ROOT)
    sys.path.insert(0, ROOT)

# The stdlib 'platform' module may already be cached in sys.modules (pytest imports
# it at startup). Evict it so that our local platform/ package is imported instead
# when test files do `from platform.onboarding...`.
if "platform" in sys.modules and not hasattr(sys.modules["platform"], "__path__"):
    # It's the stdlib file module, not our package — remove the cache entry.
    del sys.modules["platform"]
