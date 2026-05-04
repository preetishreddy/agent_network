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
