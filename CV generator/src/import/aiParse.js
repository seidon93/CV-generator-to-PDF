// Rozpoznání životopisu pomocí Claude API (volitelné, potřebuje vlastní API klíč)
import Anthropic, {
  AuthenticationError, PermissionDeniedError, RateLimitError, BadRequestError,
  PaymentRequiredError, APIConnectionError, APIError,
} from '@anthropic-ai/sdk';
import { z } from 'zod';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { PRESENT_LABEL } from './parseResume';

const MODEL = 'claude-opus-5-5';

const DateField = z.string().describe('Datum ve tvaru YYYY-MM, nebo jen YYYY, pokud měsíc není uveden. Prázdný řetězec, pokud chybí. Pro probíhající období použij PRESENT.');

const ResumeSchema = z.object({
  language: z.string().describe('Dvoupísmenný ISO 639-1 kód jazyka, ve kterém je životopis napsaný (např. cs, sk, en, de).'),
  personal: z.object({
    firstName: z.string(),
    lastName: z.string(),
    title: z.string().describe('Pracovní pozice nebo profesní titulek pod jménem.'),
    email: z.string(),
    phone: z.string(),
    address: z.string().describe('Město, případně celá adresa.'),
    summary: z.string().describe('Profil / shrnutí / představení. Prázdné, pokud v CV není.'),
  }),
  links: z.array(z.object({
    label: z.string().describe('Např. LinkedIn, GitHub, Portfolio, Web.'),
    url: z.string(),
  })),
  experience: z.array(z.object({
    title: z.string().describe('Pracovní pozice.'),
    company: z.string(),
    startDate: DateField,
    endDate: DateField,
    description: z.string().describe('Souvislý popis práce (ne odrážky).'),
    achievements: z.array(z.string()).describe('Jednotlivé odrážky / úspěchy.'),
  })),
  education: z.array(z.object({
    degree: z.string().describe('Titul, obor nebo typ studia.'),
    school: z.string(),
    startDate: DateField,
    endDate: DateField,
    description: z.string(),
    achievements: z.array(z.string()),
  })),
  skills: z.array(z.object({
    name: z.string().describe('Krátký název dovednosti nebo jazyka, bez úrovně.'),
    level: z.number().int().describe('Úroveň 0–100. Když není uvedená, odhadni z kontextu, jinak 70. Jazyky: rodilý 100, C2 95, C1 85, B2 70, B1 55, A2 35, A1 20.'),
  })),
  courses: z.array(z.object({
    name: z.string(),
    institution: z.string(),
    year: z.string().describe('Rok YYYY, nebo prázdný řetězec.'),
  })),
});

const SYSTEM_PROMPT = `Jsi nástroj, který převádí životopis do strukturovaných dat pro aplikaci na tvorbu CV.
Životopis může být v libovolném jazyce a s libovolným rozložením (sloupce, tabulky, ikony).
- Text ponech v původním jazyce životopisu, nic nepřekládej a nevymýšlej.
- Každý údaj dej do odpovídající sekce. Jazykové znalosti patří do skills.
- Sekce, které aplikace nemá (zájmy, reference, řidičský průkaz), vynech. Projekty a dobrovolnictví zařaď do experience jen tehdy, když vypadají jako pracovní zkušenost.
- Co v životopisu není, nech jako prázdný řetězec nebo prázdné pole.
- Pořadí položek zachovej tak, jak jsou v životopisu.`;

let nextId = Date.now();
const id = () => {
  nextId += 1;
  return nextId;
};

const fixDate = (d) => (/^present$/i.test((d || '').trim()) ? PRESENT_LABEL : (d || '').trim());
const clampLevel = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 70)));

const LINK_COLORS = { linkedin: '#0a66c2', github: '#111827', gitlab: '#fc6d26', behance: '#1769ff', dribbble: '#ea4c89' };

const toAppData = (r) => ({
  personal: { ...r.personal, photo: '' },
  customLinks: r.links.filter((l) => l.url).map((l) => {
    const key = Object.keys(LINK_COLORS).find((k) => l.url.toLowerCase().includes(k));
    return { id: id(), label: l.label, url: l.url.replace(/^https?:\/\//i, ''), color: key ? LINK_COLORS[key] : '#059669' };
  }),
  experience: r.experience.map((e) => ({
    id: id(), title: e.title, company: e.company, startDate: fixDate(e.startDate), endDate: fixDate(e.endDate),
    description: e.description, achievements: e.achievements.filter(Boolean).map((name) => ({ id: id(), name })),
  })),
  education: r.education.map((e) => ({
    id: id(), degree: e.degree, school: e.school, startDate: fixDate(e.startDate), endDate: fixDate(e.endDate),
    description: e.description, achievements: e.achievements.filter(Boolean).map((name) => ({ id: id(), name })),
  })),
  skills: r.skills.filter((s) => s.name).map((s) => ({ id: id(), name: s.name, level: clampLevel(s.level) })),
  courses: r.courses.filter((c) => c.name).map((c) => ({ id: id(), name: c.name, institution: c.institution, year: c.year })),
});

const friendlyError = (err) => {
  if (err instanceof AuthenticationError) return 'API klíč je neplatný. Zkontrolujte ho v nastavení importu.';
  if (err instanceof PermissionDeniedError) return 'Tento API klíč nemá oprávnění k modelu Claude.';
  if (err instanceof PaymentRequiredError) return 'Na účtu Claude Console nejsou kredity. Dobijte je v sekci Billing.';
  if (err instanceof RateLimitError) return 'Příliš mnoho požadavků na Claude API. Zkuste to za chvíli znovu.';
  if (err instanceof BadRequestError) {
    if (/credit balance/i.test(err.message)) return 'Na účtu Claude Console nejsou kredity. Dobijte je v sekci Billing.';
    return `Claude API požadavek odmítlo: ${err.message}`;
  }
  if (err instanceof APIConnectionError) return 'Nepodařilo se spojit s Claude API. Zkontrolujte připojení k internetu.';
  if (err instanceof APIError) return `Chyba Claude API (${err.status}): ${err.message}`;
  return err.message || 'Neznámá chyba při rozpoznávání pomocí AI.';
};

/**
 * Pošle životopis Claudovi a vrátí { language, data } ve formátu aplikace.
 * PDF se posílá celé (Claude vidí i rozložení), ostatní formáty jako text.
 */
export const parseResumeWithAI = async ({ apiKey, text, pdfBase64 }) => {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const content = pdfBase64
    ? [
      { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 } },
      { type: 'text', text: 'Převeď tento životopis do strukturovaných dat.' },
    ]
    : [{ type: 'text', text: `Převeď tento životopis do strukturovaných dat.\n\n<zivotopis>\n${text}\n</zivotopis>` }];

  let response;
  try {
    response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM_PROMPT,
      output_config: { effort: 'low', format: betaZodOutputFormat(ResumeSchema) },
      messages: [{ role: 'user', content }],
    });
  } catch (err) {
    throw new Error(friendlyError(err));
  }

  if (response.stop_reason === 'refusal') {
    throw new Error('Claude odmítl tento dokument zpracovat.');
  }
  if (response.stop_reason === 'max_tokens') {
    throw new Error('Životopis je pro rozpoznání příliš dlouhý.');
  }
  if (!response.parsed_output) {
    throw new Error('Odpověď AI se nepodařilo přečíst.');
  }
  const result = response.parsed_output;
  return { language: (result.language || '').toLowerCase().slice(0, 2), data: toAppData(result) };
};
