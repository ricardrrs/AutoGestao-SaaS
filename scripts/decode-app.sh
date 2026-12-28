#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cat "$ROOT"/src/.repair/app.b64.* | base64 -d > "$ROOT/src/App.tsx"
wc -c "$ROOT/src/App.tsx"
grep -q "export default function App" "$ROOT/src/App.tsx" && echo "OK: App.tsx assembled"
