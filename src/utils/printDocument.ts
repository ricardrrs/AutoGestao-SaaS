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
    line-height: 1.3 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body { width: 100% !important; }
  .print-page {
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #1d2d3e !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    position: static !important;
    font-family: '72', '72full', 'Segoe UI', system-ui, sans-serif !important;
    font-size: 9.5pt !important;
    line-height: 1.3 !important;
  }
  .no-print { display: none !important; }
  .print-page, .print-page * { color-scheme: light; }

  /* Cabeçalho tipo SAP Object Header / Object */
  .print-page .print-header,
  .print-page > .border-b-2 {
    border-bottom: 2px solid #0070f2 !important;
    margin-bottom: 8px !important;
    padding-bottom: 8px !important;
  }
  .print-page h1 {
    font-size: 14pt !important;
    font-weight: 700 !important;
    color: #1d2d3e !important;
    margin: 0 0 2px 0 !important;
    letter-spacing: -0.01em !important;
  }
  .print-page h2 {
    font-size: 11pt !important;
    font-weight: 700 !important;
    color: #1d2d3e !important;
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

  /* Badge de tipo de documento (Horizon brand) */
  .print-page .print-doc-badge,
  .print-page .bg-amber-500 {
    background-color: #0070f2 !important;
    color: #ffffff !important;
    border-radius: 4px !important;
    font-weight: 700 !important;
    letter-spacing: 0.03em !important;
  }

  /* Boxes informativos */
  .print-page .bg-slate-50,
  .print-page .bg-amber-50,
  .print-page .bg-amber-50\\/70 {
    background-color: #f5f6f7 !important;
    border-color: #d5dadd !important;
    color: #1d2d3e !important;
  }
  .print-page .border-slate-200,
  .print-page .border-slate-300,
  .print-page .border-amber-200,
  .print-page .border-amber-200\\/80 {
    border-color: #d5dadd !important;
  }
  .print-page .text-amber-950,
  .print-page .text-amber-900,
  .print-page .text-amber-800 {
    color: #0070f2 !important;
  }
  .print-page .text-slate-950,
  .print-page .text-slate-900,
  .print-page .text-slate-800 {
    color: #1d2d3e !important;
  }
  .print-page .text-slate-700,
  .print-page .text-slate-600 {
    color: #556b82 !important;
  }
  .print-page .text-slate-500,
  .print-page .text-slate-400 {
    color: #758ca4 !important;
  }

  /* Compactação */
  .print-page .mb-6 { margin-bottom: 12px !important; }
  .print-page .mb-4 { margin-bottom: 8px !important; }
  .print-page .mb-2 { margin-bottom: 4px !important; }
  .print-page .p-4 { padding: 10px 12px !important; }
  .print-page .p-3, .print-page .p-3\\.5, .print-page .p-2 { padding: 6px 8px !important; }
  .print-page .rounded-lg, .print-page .rounded-xl, .print-page .rounded {
    border-radius: 4px !important;
  }

  /* Tabelas Fiori / Horizon */
  .print-page table {
    width: 100% !important;
    border-collapse: collapse !important;
    page-break-inside: auto !important;
    font-size: 8.5pt !important;
    line-height: 1.25 !important;
    border: 1px solid #d5dadd !important;
  }
  .print-page thead { display: table-header-group !important; }
  .print-page thead,
  .print-page thead tr,
  .print-page .bg-slate-100 {
    background-color: #eff1f2 !important;
  }
  /* Células densas — força zero no vertical (ganha de Tailwind/py-* e mobile CSS) */
  .print-page table {
    border-spacing: 0 !important;
    border-collapse: collapse !important;
  }
  .print-page table th,
  .print-page table td,
  .print-page thead th,
  .print-page tbody td {
    padding: 0 4px !important;
    padding-top: 0 !important;
    padding-bottom: 0 !important;
    margin: 0 !important;
    line-height: 1.12 !important;
    min-height: 0 !important;
    height: auto !important;
    vertical-align: middle !important;
    page-break-inside: avoid !important;
  }
  .print-page table th {
    font-size: 7.5pt !important;
    font-weight: 700 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.03em !important;
    color: #556b82 !important;
    border-bottom: 1px solid #d5dadd !important;
    border-right: 1px solid #eaecee !important;
    background-color: #eff1f2 !important;
  }
  .print-page table th,
  .print-page table td {
    padding-top: 0 !important;
    padding-bottom: 0 !important;
    margin-top: 0 !important;
    margin-bottom: 0 !important;
    line-height: 1.15 !important;
    vertical-align: middle !important;
  }
  .print-page table td {
    font-size: 8.5pt !important;
    color: #1d2d3e !important;
    border-top: none !important;
    border-bottom: none !important;
    border-right: 1px solid #f0f1f2 !important;
  }
  .print-page table th {
    border-top: none !important;
    border-bottom: 1px solid #d5dadd !important;
  }
  .print-page tbody tr,
  .print-page thead tr {
    height: auto !important;
    min-height: 0 !important;
    border-top: none !important;
    border-bottom: none !important;
  }
  .print-page table .divide-y > :not([hidden]) ~ :not([hidden]),
  .print-page table.divide-y > :not([hidden]) ~ :not([hidden]),
  .print-page tbody.divide-y > :not([hidden]) ~ :not([hidden]) {
    border-top-width: 0 !important;
    border-top: none !important;
  }
  /* Anula utilitários Tailwind de padding vertical dentro da tabela */
  .print-page table .py-0,
  .print-page table .py-0\\.5,
  .print-page table .py-1,
  .print-page table .py-1\\.5,
  .print-page table .py-2,
  .print-page table .py-2\\.5,
  .print-page table .py-3,
  .print-page table .py-3\\.5,
  .print-page table .py-4,
  .print-page table [class*="py-"],
  .print-page table [class*="pt-"],
  .print-page table [class*="pb-"] {
    padding-top: 0 !important;
    padding-bottom: 0 !important;
  }
  .print-page table td > div,
  .print-page table td > span {
    margin-top: 0 !important;
    margin-bottom: 0 !important;
  }
  .print-page tr:nth-child(even) td {
    background-color: #fafbfb !important;
  }
  .print-page tr { page-break-inside: avoid !important; }

  /* Totais e destaques */
  .print-page .font-bold.text-amber-400,
  .print-page .text-amber-400,
  .print-page .text-amber-500 {
    color: #0070f2 !important;
  }
  .print-page .border-amber-500\\/30,
  .print-page .border-amber-500 {
    border-color: rgba(0, 112, 242, 0.35) !important;
  }

  /* Rodapé / assinaturas */
  .print-page .mt-10, .print-page .mt-8, .print-page .mt-12 {
    margin-top: 12px !important;
  }
  .print-page .pt-8, .print-page .pt-6 {
    padding-top: 10px !important;
  }
  .print-page img {
    max-width: 140px !important;
    max-height: 48px !important;
    object-fit: contain !important;
  }

  /* Totais — sem espaçamento vertical extra */
  .print-page .print-totals,
  .print-page .print-totals * {
    margin-top: 0 !important;
    margin-bottom: 0 !important;
    padding-top: 0 !important;
    padding-bottom: 0 !important;
    line-height: 1.15 !important;
  }
  .print-page .print-totals {
    margin-top: 2px !important;
    margin-bottom: 2px !important;
  }
  .print-page .print-totals > div,
  .print-page .print-totals .space-y-1\\.5 > :not([hidden]) ~ :not([hidden]),
  .print-page .print-totals .space-y-1 > :not([hidden]) ~ :not([hidden]),
  .print-page .print-totals .space-y-2 > :not([hidden]) ~ :not([hidden]) {
    margin-top: 0 !important;
    padding-top: 0 !important;
    padding-bottom: 0 !important;
  }
  .print-page .print-totals .border-t {
    padding-top: 0 !important;
    margin-top: 0 !important;
  }
  .print-page .print-totals p {
    margin: 0 !important;
    line-height: 1.15 !important;
  }
  .print-page .print-footer,
  .print-page footer {
    margin-top: 12px !important;
    padding-top: 6px !important;
    border-top: 1px solid #d5dadd !important;
    font-size: 7.5pt !important;
    color: #758ca4 !important;
  }
`;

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
      // Somente células de tabela — não altera cabeçalho, boxes, assinaturas etc.
      const st = doc.createElement('style');
      st.setAttribute('data-autogestao', 'table-row-pad');
      st.textContent = `
        .print-page table th,
        .print-page table td,
        table.print-dense th,
        table.print-dense td {
          padding-top: 0 !important;
          padding-bottom: 0 !important;
          margin-top: 0 !important;
          margin-bottom: 0 !important;
          line-height: 1.05 !important;
          border-top: none !important;
          border-bottom: none !important;
        }
        .print-page table thead th {
          border-bottom: 1px solid #d5dadd !important;
        }
        .print-page table tbody tr,
        .print-page table thead tr,
        .print-page table .divide-y > :not([hidden]) ~ :not([hidden]) {
          border-top: none !important;
          border-bottom: none !important;
        }
        .print-page table td > div {
          margin: 0 !important;
          padding: 0 !important;
          line-height: 1.05 !important;
        }
      `;
      // evita duplicar a cada chamada
      doc.querySelectorAll('style[data-autogestao="table-row-pad"]').forEach((n) => n.remove());
      doc.head.appendChild(st);

      doc.querySelectorAll('.print-page table, table').forEach((tbl) => {
        (tbl as HTMLElement).classList.add('print-dense');
        (tbl as HTMLElement).style.setProperty('border-collapse', 'collapse', 'important');
        (tbl as HTMLElement).style.setProperty('border-spacing', '0', 'important');
      });

      doc.querySelectorAll('.print-page table th, .print-page table td, table th, table td').forEach((el) => {
        const cell = el as HTMLElement;
        // Preserva layout da planilha do BM (bordas e padding)
        if (cell.closest('table.bm-print-table')) return;
        cell.style.setProperty('padding-top', '0', 'important');
        cell.style.setProperty('padding-bottom', '0', 'important');
        cell.style.setProperty('line-height', '1.05', 'important');
        cell.style.setProperty('border-top', 'none', 'important');
        cell.style.setProperty('border-bottom', 'none', 'important');
      });
      doc.querySelectorAll('.print-page table thead th').forEach((el) => {
        (el as HTMLElement).style.setProperty('border-bottom', '1px solid #d5dadd', 'important');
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
