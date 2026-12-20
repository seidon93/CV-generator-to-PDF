// Načtení textu ze souboru s životopisem (PDF, Word .docx, TXT, JSON)

export const FORMAT_LABELS = {
  pdf: 'PDF',
  docx: 'Word (.docx)',
  txt: 'Text (.txt)',
  json: 'JSON z této aplikace',
};

export const ACCEPTED_FILES = '.pdf,.docx,.txt,.json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,application/json';

export const detectFormat = (file) => {
  const name = (file.name || '').toLowerCase();
  const type = file.type || '';
  if (name.endsWith('.pdf') || type === 'application/pdf') return 'pdf';
  if (name.endsWith('.docx') || type.includes('wordprocessingml')) return 'docx';
  if (name.endsWith('.json') || type === 'application/json') return 'json';
  if (name.endsWith('.txt') || type.startsWith('text/')) return 'txt';
  if (name.endsWith('.doc')) {
    throw new Error('Starý formát Wordu (.doc) není podporovaný. Uložte prosím soubor ve Wordu jako .docx nebo PDF.');
  }
  throw new Error('Nepodporovaný formát souboru. Nahrajte prosím PDF, Word (.docx), text (.txt) nebo JSON.');
};

const readAsArrayBuffer = (file) => (file.arrayBuffer
  ? file.arrayBuffer()
  : new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  }));

const readAsText = (file) => (file.text
  ? file.text()
  : new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  }));

const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
};

// Poskládá textové úryvky PDF do řádků podle jejich svislé polohy na stránce
const pageItemsToLines = (items) => {
  const rows = [];
  items.forEach((item) => {
    if (!item.str || !item.str.trim()) return;
    const x = item.transform[4];
    const y = item.transform[5];
    const height = Math.abs(item.transform[3]) || 10;
    let row = rows.find((r) => Math.abs(r.y - y) <= Math.max(2, height * 0.4));
    if (!row) {
      row = { y, items: [] };
      rows.push(row);
    }
    row.items.push({ x, width: item.width || 0, str: item.str, height });
  });

  rows.sort((a, b) => b.y - a.y);
  return rows.map((row) => {
    row.items.sort((a, b) => a.x - b.x);
    let line = '';
    let lastEnd = null;
    row.items.forEach((it) => {
      if (lastEnd !== null) {
        const gap = it.x - lastEnd;
        // Velká mezera = jiný sloupec/oddělená část, malá = jen mezera mezi slovy
        if (gap > it.height * 2) line += '   ';
        else if (gap > it.height * 0.15 && !line.endsWith(' ') && !it.str.startsWith(' ')) line += ' ';
      }
      line += it.str;
      lastEnd = it.x + it.width;
    });
    return line.replace(/\s+$/, '');
  });
};

const extractPdf = async (buffer) => {
  const pdfjs = await import('pdfjs-dist/build/pdf');
  // PDF se zpracuje přímo v aplikaci (bez samostatného workeru) – funguje to i offline v Electronu
  if (!window.pdfjsWorker) {
    const worker = await import('pdfjs-dist/build/pdf.worker');
    window.pdfjsWorker = worker.WorkerMessageHandler ? worker : worker.default;
  }
  // pdf.js si data převezme, proto mu dáváme kopii
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer.slice(0)), isEvalSupported: false }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    pages.push(pageItemsToLines(content.items).join('\n'));
  }
  await doc.destroy();
  return pages.join('\n\n');
};

const extractDocx = async (buffer) => {
  const mammoth = await import('mammoth');
  const lib = mammoth.extractRawText ? mammoth : mammoth.default;
  // Přes HTML, aby se zachovaly odrážky (v čistém textu Word odrážky ztrácí)
  const result = await lib.convertToHtml({ arrayBuffer: buffer });
  const doc = new DOMParser().parseFromString(result.value, 'text/html');
  const lines = [];
  doc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, td').forEach((el) => {
    if (el.tagName === 'TD' && el.querySelector('p, li')) return;
    if (el.tagName === 'P' && el.closest('li')) return;
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    if (text) lines.push(el.tagName === 'LI' ? `• ${text}` : text);
  });
  return lines.join('\n');
};

/**
 * Načte soubor a vrátí { format, text, base64?, json? }.
 * base64 se vrací jen u PDF, aby ho AI režim mohl poslat celé i s rozložením.
 */
export const readResumeFile = async (file) => {
  const format = detectFormat(file);

  if (format === 'json') {
    const text = await readAsText(file);
    try {
      return { format, json: JSON.parse(text) };
    } catch {
      throw new Error('Soubor JSON se nepodařilo přečíst. Ujistěte se, že jde o soubor uložený touto aplikací.');
    }
  }

  if (format === 'txt') {
    return { format, text: (await readAsText(file)).replace(/\r\n?/g, '\n') };
  }

  const buffer = await readAsArrayBuffer(file);
  if (format === 'pdf') {
    const text = await extractPdf(buffer);
    return { format, text, base64: arrayBufferToBase64(buffer) };
  }
  return { format, text: await extractDocx(buffer) };
};
