#!/usr/bin/env bash
# Starts the weekly drafts on Mac and Linux. The work itself is in weekly.mjs.
cd "$(dirname "$0")/.." || exit 1
# The scheduler knows only a few folders. Add the folder of `which node` and `which claude` (or `which opencode`) if they are not here.
export PATH="$HOME/.local/bin:$HOME/.opencode/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  mkdir -p reports
  echo "- $(date): the weekly drafts did not start, because node was not found. Add its folder to the PATH line in jobs/run.sh" >> reports/NEEDS-PERSON.md
  exit 1
fi
exec node jobs/weekly.mjs
