#!/usr/bin/env sh
set -eu

test -f .github/workflows/pages.yml
test -f .nojekyll
echo "GitHub Pages deployment files are present."
