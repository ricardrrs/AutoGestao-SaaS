import { storage } from './services/storage';
import { downloadFile } from './utils/formatters';

export async function downloadBackup(showToast: (m: string) => void) {
  try {
    const { json, counts } = await storage.exportBackupFromServer();
    const date = new Date().toISOString().split('T')[0];
    downloadFile(json, `backup-autogestao-${date}.json`, 'application/json');
    const summary = counts
      ? Object.entries(counts)
          .filter(([, n]) => Number(n) > 0)
          .map(([k, n]) => `${k}:${n}`)
          .slice(0, 6)
          .join(' · ')
      : '';
    showToast(summary ? `Backup baixado do servidor (${summary})` : 'Backup baixado do servidor.');
  } catch (e: any) {
    try {
      const json = storage.exportBackupJson();
      const date = new Date().toISOString().split('T')[0];
      downloadFile(json, `backup-autogestao-${date}.json`, 'application/json');
      showToast('Backup baixado (cópia em memória — API indisponível).');
    } catch {
      showToast(`Falha ao baixar backup: ${e?.message || e}`);
    }
  }
}

export async function restoreBackup(
  jsonContent: string,
  reloadData: () => void,
  showToast: (m: string) => void,
) {
  try {
    const result = await storage.restoreBackup(jsonContent);
    if (!result.success) {
      showToast(`Falha ao restaurar: ${(result as any).message || 'erro desconhecido'}`);
      return;
    }
    await storage.reloadFromServer();
    reloadData();
    const imported = (result as any).imported;
    const detail =
      imported && typeof imported === 'object'
        ? Object.entries(imported)
            .filter(([, n]) => Number(n) > 0)
            .map(([k, n]) => `${k}:${n}`)
            .slice(0, 8)
            .join(' · ')
        : '';
    showToast(detail ? `Backup restaurado (${detail}).` : 'Backup restaurado com sucesso.');
  } catch (e: any) {
    showToast(`Falha ao restaurar: ${e?.message || e}`);
  }
}
