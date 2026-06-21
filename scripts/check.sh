#!/usr/bin/env sh
set -eu

test -f index.html
test -f styles.css
test -f app.js
python3 -c "from pathlib import Path; [Path(name).read_text(encoding='utf-8') for name in ('index.html', 'styles.css', 'app.js')]"
echo "Static project files are present."
