#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
echo "Restaurando src/App.tsx a partir do commit cb088c8 e aplicando patch de backup..."
curl -sL "https://raw.githubusercontent.com/ricardrrs/AutoGestao-SaaS/cb088c840611497431226696d59f5f3574637d7b/src/App.tsx" -o src/App.tsx

python3 - <<'PY2'
from pathlib import Path
import re
p = Path("src/App.tsx")
text = p.read_text()
if "backupHandlers" not in text:
    text = text.replace(
        "import { downloadFile } from './utils/formatters';",
        "import { downloadFile } from './utils/formatters';\nimport { downloadBackup, restoreBackup } from './backupHandlers';",
        1,
    )
text, n = re.subn(
    r"  const handleBackupDownload = async \(\) => \{[\s\S]*?showToast\('C\u00f3pia de seguran\u00e7a baixada!'\);\n  \};",
    "  const handleBackupDownload = async () => { await downloadBackup(showToast); };\n\n  const handleBackupRestore = async (jsonContent: string) => { await restoreBackup(jsonContent, reloadData, showToast); };",
    text,
    count=1,
)
if n != 1:
    raise SystemExit(f"patch handler falhou n={n}")
if "onBackupRestore={handleBackupRestore}" not in text:
    text = text.replace(
        "                  onBackupDownload={handleBackupDownload}\n                  onRefreshData={async () => {",
        "                  onBackupDownload={handleBackupDownload}\n                  onBackupRestore={handleBackupRestore}\n                  onRefreshData={async () => {",
        1,
    )
p.write_text(text)
print("App.tsx OK", p.stat().st_size)
PY2

echo "Pronto. Execute: sudo docker compose up -d --build"
