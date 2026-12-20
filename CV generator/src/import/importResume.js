import { readResumeFile } from './extractText';
import { parseResumeText } from './parseResume';

/**
 * Celý import: přečte soubor, rozpozná jazyk a sekce (AI, nebo offline) a vrátí výsledek k potvrzení.
 * Výsledek: { format, method: 'json' | 'ai' | 'offline', language, data, warnings }
 */
export const importResume = async (file, { useAI = false, apiKey = '' } = {}) => {
  const read = await readResumeFile(file);
  const warnings = [];

  if (read.format === 'json') {
    return { format: 'json', method: 'json', language: null, data: read.json, warnings };
  }

  const hasText = (read.text || '').replace(/\s/g, '').length >= 30;

  if (useAI && apiKey) {
    try {
      // Načítá se až při použití, aby se SDK nestahovalo, když AI nikdo nepoužívá
      const { parseResumeWithAI } = await import('./aiParse');
      const result = await parseResumeWithAI({ apiKey, text: read.text, pdfBase64: read.format === 'pdf' ? read.base64 : null });
      return { format: read.format, method: 'ai', language: result.language, data: result.data, warnings };
    } catch (err) {
      if (!hasText) throw err;
      warnings.push({ text: 'AI rozpoznání se nepovedlo. Použilo se offline rozpoznání.', detail: err.message });
    }
  }

  if (!hasText) {
    throw new Error(read.format === 'pdf'
      ? 'V PDF není žádný text – nejspíš jde o naskenovaný obrázek. Zapněte rozpoznání pomocí AI, které umí číst i skeny.'
      : 'Soubor neobsahuje žádný text.');
  }

  const result = parseResumeText(read.text);
  if (result.sectionsFound.length === 0) {
    warnings.push({ text: 'V dokumentu se nenašly žádné nadpisy sekcí, takže se podařilo převzít jen kontaktní údaje. Pro přesnější výsledek zkuste rozpoznání pomocí AI.' });
  }
  return { format: read.format, method: 'offline', language: result.language, data: result.data, warnings };
};
