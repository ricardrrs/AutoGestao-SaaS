#!/bin/sh
# Restaura src/App.tsx a partir do último commit válido e liga restore de backup.
# Usado no host (EC2) e no Docker build.
set -eu
ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "[fix] Restaurando src/App.tsx..."
curl -fsSL "https://raw.githubusercontent.com/ricardrrs/AutoGestao-SaaS/cb088c840611497431226696d59f5f3574637d7b/src/App.tsx" -o src/App.tsx

# backupHandlers (download/restore)
if [ ! -f src/backupHandlers.ts ]; then
  curl -fsSL "https://raw.githubusercontent.com/ricardrrs/AutoGestao-SaaS/main/src/backupHandlers.ts" -o src/backupHandlers.ts || true
fi

python3 - <<'PY'
from pathlib import Path
import re
p = Path("src/App.tsx")
text = p.read_text(encoding="utf-8")
if "backupHandlers" not in text:
    text = text.replace(
        "import { downloadFile } from './utils/formatters';",
        "import { downloadFile } from './utils/formatters';\nimport { downloadBackup, restoreBackup } from './backupHandlers';",
        1,
    )
text, n = re.subn(
    r"  const handleBackupDownload = async \(\) => \{.*?\n  \};",
    "  const handleBackupDownload = async () => { await downloadBackup(showToast); };\n\n  const handleBackupRestore = async (jsonContent: string) => { await restoreBackup(jsonContent, reloadData, showToast); };",
    text,
    count=1,
    flags=re.S,
)
if n != 1:
    raise SystemExit(f"patch handler falhou n={n}")
if "onBackupRestore={handleBackupRestore}" not in text:
    text = text.replace(
        "                  onBackupDownload={handleBackupDownload}\n                  onRefreshData={async () => {",
        "                  onBackupDownload={handleBackupDownload}\n                  onBackupRestore={handleBackupRestore}\n                  onRefreshData={async () => {",
        1,
    )
p.write_text(text, encoding="utf-8")
print("[fix] App.tsx OK", p.stat().st_size)
if "export default function App" not in text:
    raise SystemExit("App.tsx sem export default")
PY

echo "[fix] Concluído."
