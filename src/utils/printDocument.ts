/**
 * Impressão isolada via iframe:
 * 1. Localiza .print-page do modal aberto
 * 2. Copia estilos da página (Tailwind) + CSS de impressão
 * 3. Clona o HTML do documento
 * 4. Chama print() no iframe (sem sidebar/header da aplicação)
 */

const EXTRA_PRINT_CSS = `
  /* SAP Morning Horizon — documentos / relatórios */
  @page { size: A4 portrait; margin: 10mm 9mm 12mm 9mm; }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #1d2d3e !important;
    font-family: '72', '72full', 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif !important;
    font-size: 9.5pt !important;
    line-height: 1.35 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body { width: 100% !important; }
  .print-page {
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
    padding: 4mm 2mm !important;
    background: #ffffff !important;
    color: #1d2d3e !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    position: static !important;
    font-family: '72', '72full', 'Segoe UI', system-ui, sans-serif !important;
    font-size: 9.5pt !important;
    line-height: 1.35 !important;
  }
  .no-print { display: none !important; }
  .print-page, .print-page * { color-scheme: light; }

  .print-page .print-header,
  .print-page > .border-b-2 {
    border-bottom: 2px solid #1e293b !important;
    margin-bottom: 8px !important;
    padding-bottom: 8px !important;
  }
  .print-page h1 {
    font-size: 13pt !important;
    font-weight: 700 !important;
    color: #0f172a !important;
    margin: 0 0 2px 0 !important;
  }
  .print-page h2 {
    font-size: 11pt !important;
    font-weight: 700 !important;
    color: #0f172a !important;
    margin: 0 0 2px 0 !important;
  }
  .print-page h3 {
    font-size: 9pt !important;
    font-weight: 700 !important;
    color: #0070f2 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.04em !important;
    margin: 10px 0 6px 0 !important;
    padding-bottom: 4px !important;
    border-bottom: 1px solid #d5dadd !important;
    page-break-after: avoid !important;
  }
  .print-page p { margin: 0 0 2px 0 !important; color: #1d2d3e !important; }

  .print-page .bg-slate-50,
  .print-page .bg-amber-50 {
    background-color: #f8fafc !important;
    border-color: #d5dadd !important;
  }
  .print-page .border-slate-200,
  .print-page .border-slate-300 {
    border-color: #cbd5e1 !important;
  }
  .print-page .text-slate-950,
  .print-page .text-slate-900,
  .print-page .text-slate-800 { color: #0f172a !important; }
  .print-page .text-slate-700,
  .print-page .text-slate-600 { color: #334155 !important; }
  .print-page .text-slate-500,
  .print-page .text-slate-400 { color: #64748b !important; }
  .print-page .text-emerald-700 { color: #047857 !important; }
  .print-page .text-red-700 { color: #b91c1c !important; }

  .print-page .mb-6 { margin-bottom: 12px !important; }
  .print-page .mb-4 { margin-bottom: 8px !important; }
  .print-page .mb-3 { margin-bottom: 8px !important; }
  .print-page .mb-2 { margin-bottom: 4px !important; }
  .print-page .p-4 { padding: 10px 12px !important; }
  .print-page .p-3 { padding: 8px 10px !important; }
  .print-page .rounded-lg,
  .print-page .rounded-xl,
  .print-page .rounded { border-radius: 4px !important; }

  /* Tabelas genéricas (outros documentos) */
  .print-page table {
    width: 100% !important;
    border-collapse: collapse !important;
    border-spacing: 0 !important;
    border: 1px solid #cbd5e1 !important;
    page-break-inside: auto !important;
  }
  .print-page thead { display: table-header-group !important; }
  .print-page thead,
  .print-page thead tr,
  .print-page thead th {
    background-color: #eff1f2 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .print-page table th,
  .print-page table td {
    border: 1px solid #cbd5e1 !important;
    padding: 4px 6px !important;
    vertical-align: top !important;
    line-height: 1.25 !important;
  }
  .print-page tr { page-break-inside: avoid !important; }

  /* ===== BM: planilha idêntica à pré-visualização ===== */
  .print-page table.bm-print-table {
    width: 100% !important;
    border-collapse: collapse !important;
    border: 1px solid #94a3b8 !important;
    font-size: 8.5pt !important;
  }
  .print-page table.bm-print-table th,
  .print-page table.bm-print-table td {
    border: 1px solid #94a3b8 !important;
    padding: 5px 6px !important;
    line-height: 1.3 !important;
    vertical-align: top !important;
  }
  .print-page table.bm-print-table thead th {
    background-color: #eff1f2 !important;
    color: #475569 !important;
    font-weight: 600 !important;
    border: 1px solid #94a3b8 !important;
    padding: 6px 6px !important;
  }
  .print-page table.bm-print-table tbody td {
    color: #0f172a !important;
  }
  .print-page table.bm-print-table .font-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace !important;
  }

  .print-page img {
    max-width: 140px !important;
    max-height: 64px !important;
    object-fit: contain !important;
  }
  .print-page .print-totals {
    page-break-inside: avoid !important;
  }
  .print-page .print-totals .border-t {
    border-top: 1px solid #94a3b8 !important;
    padding-top: 6px !important;
    margin-top: 4px !important;
  }
  .print-page .grid { display: grid !important; }
  .print-page .grid-cols-2 {
    grid-template-columns: 1fr 1fr !important;
    gap: 12px !important;
  }
`

function findPrintRoot(from?: HTMLElement | null): HTMLElement | null {
  if (from) {
    const root = from.closest('[data-print-root]') as HTMLElement | null;
    if (root) {
      const page = root.querySelector('.print-page') as HTMLElement | null;
      if (page) return page;
    }
  }
  const pages = Array.from(document.querySelectorAll('.print-page')) as HTMLElement[];
  return pages.length ? pages[pages.length - 1] : null;
}

function collectParentStyles(): string {
  const chunks: string[] = [];
  // <style> tags (Vite/Tailwind injecta aqui)
  document.querySelectorAll('style').forEach((el) => {
    if (el.textContent) chunks.push(el.textContent);
  });
  // <link rel="stylesheet"> — copia href para o iframe
  // (tratado separadamente ao montar o head)
  return chunks.join('\n');
}

function collectStylesheetHrefs(): string[] {
  const hrefs: string[] = [];
  document.querySelectorAll('link[rel="stylesheet"]').forEach((el) => {
    const href = (el as HTMLLinkElement).href;
    if (href) hrefs.push(href);
  });
  return hrefs;
}

/**
 * Imprime o `.print-page` do modal em um iframe limpo.
 */
export function printDocument(triggerEl?: HTMLElement | null): void {
  const source = findPrintRoot(triggerEl || null);
  if (!source) {
    console.error('[printDocument] Nenhum .print-page encontrado no DOM');
    alert('Não foi possível localizar o documento para impressão.');
    return;
  }

  const old = document.getElementById('autogestao-print-frame');
  if (old) old.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'autogestao-print-frame';
  iframe.setAttribute('aria-hidden', 'true');
  // Fora da tela, mas com tamanho real — alguns browsers ignoram print de iframe 0x0
  iframe.style.cssText =
    'position:fixed;left:0;top:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none;z-index:-1;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    alert('Falha ao preparar a impressão. Tente novamente.');
    return;
  }

  const styleText = collectParentStyles();
  const hrefs = collectStylesheetHrefs();
  const linkTags = hrefs.map((h) => `<link rel="stylesheet" href="${h}">`).join('\n');

  const clone = source.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.no-print').forEach((n) => n.remove());

  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Impressão — AutoGestão</title>
  ${linkTags}
  <style>${styleText}</style>
  <style>${EXTRA_PRINT_CSS}</style>
</head>
<body></body>
</html>`);
  doc.close();

  // importNode após close
  const imported = doc.importNode(clone, true);
  doc.body.appendChild(imported);

  // Compacta tabelas: estilos inline com !important vencem Tailwind carregado via <link>
    const densifyTables = () => {
    try {
      // Não compacta a planilha do BM — deve sair igual à pré-visualização
      doc.querySelectorAll('.print-page table:not(.bm-print-table)').forEach((tbl) => {
        (tbl as HTMLElement).style.setProperty('border-collapse', 'collapse', 'important');
        (tbl as HTMLElement).style.setProperty('border-spacing', '0', 'important');
      });

      doc.querySelectorAll('.print-page table:not(.bm-print-table) th, .print-page table:not(.bm-print-table) td').forEach((el) => {
        const cell = el as HTMLElement;
        // Mantém padding legível (antes zerava e a impressão ficava diferente do preview)
        const isHead = cell.tagName === 'TH';
        cell.style.setProperty('padding-top', isHead ? '5px' : '4px', 'important');
        cell.style.setProperty('padding-bottom', isHead ? '5px' : '4px', 'important');
        cell.style.setProperty('padding-left', '6px', 'important');
        cell.style.setProperty('padding-right', '6px', 'important');
        cell.style.setProperty('line-height', '1.25', 'important');
        cell.style.setProperty('border', '1px solid #cbd5e1', 'important');
      });

      // BM: reforça bordas e padding iguais ao preview na tela
      doc.querySelectorAll('table.bm-print-table th, table.bm-print-table td').forEach((el) => {
        const cell = el as HTMLElement;
        cell.style.setProperty('border', '1px solid #94a3b8', 'important');
        cell.style.setProperty('padding', '5px 6px', 'important');
        cell.style.setProperty('line-height', '1.3', 'important');
        cell.style.setProperty('vertical-align', 'top', 'important');
      });
      doc.querySelectorAll('table.bm-print-table thead th').forEach((el) => {
        const cell = el as HTMLElement;
        cell.style.setProperty('background-color', '#eff1f2', 'important');
        cell.style.setProperty('font-weight', '600', 'important');
      });
    } catch (e) {
      console.warn('[printDocument] densifyTables', e);
    }
  };
  densifyTables();

  const cleanup = () => {
    try {
      iframe.remove();
    } catch {
      /* ignore */
    }
  };

  const doPrint = () => {
    densifyTables();
    try {
      win.focus();
      const onAfter = () => {
        win.removeEventListener('afterprint', onAfter);
        cleanup();
      };
      win.addEventListener('afterprint', onAfter);
      // Fallback de limpeza
      setTimeout(cleanup, 120_000);
      win.print();
    } catch (err) {
      console.error('[printDocument]', err);
      cleanup();
    }
  };

  // Espera folhas de estilo + imagens
  const images = Array.from(doc.images || []);
  const imageWait = Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) return resolve();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          setTimeout(() => resolve(), 2000);
        }),
    ),
  );

  const styleWait = Promise.all(
    Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).map(
      (link) =>
        new Promise<void>((resolve) => {
          const el = link as HTMLLinkElement;
          if (el.sheet) return resolve();
          el.onload = () => resolve();
          el.onerror = () => resolve();
          setTimeout(() => resolve(), 2000);
        }),
    ),
  );

  Promise.all([imageWait, styleWait]).then(() => {
    // Dois frames de layout
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(doPrint, 50);
      });
    });
  });
}

export default printDocument;
