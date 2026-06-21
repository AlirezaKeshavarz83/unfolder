#!/usr/bin/env sh
set -eu

if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 is required to run the local static server." >&2
  exit 1
fi

if ! command -v git >/dev/null 2>&1; then
  echo "git is required for repository setup and GitHub deployment." >&2
  exit 1
fi

echo "Prerequisites are available. No package installation is required."
