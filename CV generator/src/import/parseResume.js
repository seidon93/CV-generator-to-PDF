// Offline rozpoznání životopisu: rozdělí text na sekce podle nadpisů (v několika jazycích)
// a z každé sekce vytáhne údaje ve tvaru, který používá aplikace.
import {
  normalize, SECTION_HEADINGS, detectLanguage, MONTHS, PRESENT_WORDS,
  LEVEL_WORDS, CEFR_LEVELS, COMPANY_HINTS, SCHOOL_HINTS,
} from './languages';

export const PRESENT_LABEL = 'Současnost';

const DOC_TITLES = new Set(['zivotopis', 'curriculum vitae', 'cv', 'resume', 'lebenslauf', 'zyciorys', 'curriculum', 'profesni zivotopis', 'strukturovany zivotopis']);

const HEADING_LOOKUP = new Map();
Object.entries(SECTION_HEADINGS).forEach(([section, words]) => {
  words.forEach((w) => HEADING_LOOKUP.set(w, section));
});
const HEADING_KEYS = [...HEADING_LOOKUP.keys()];

// Editační vzdálenost (počet překlepů) mezi dvěma slovy
export const editDistance = (a, b) => {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const tmp = prev[j];
      const swap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1), swap ? diag : Infinity);
      diag = tmp;
    }
  }
  return prev[b.length];
};

// Kolik překlepů se toleruje podle délky slova (krátká slova musí sedět přesně)
const allowedTypos = (len) => (len >= 9 ? 2 : len >= 5 ? 1 : 0);

/** Najde v seznamu nejpodobnější výraz s tolerancí překlepů, nebo null. */
export const fuzzyFind = (word, candidates) => {
  const max = allowedTypos(word.length);
  if (!max) return null;
  let best = null;
  let bestDist = max + 1;
  candidates.forEach((c) => {
    if (Math.abs(c.length - word.length) > max || allowedTypos(c.length) === 0) return;
    const d = editDistance(word, c);
    if (d < bestDist) {
      best = c;
      bestDist = d;
    }
  });
  return best;
};

let idCounter = Date.now();
const nextId = () => {
  idCounter += 1;
  return idCounter;
};

const wordCount = (s) => (s.trim().match(/\S+/g) || []).length;

// Normalizace se zachováním délky řetězce (aby šly pozice použít i v původním textu)
const fold = (s) => s.split('').map((c) => normalize(c)[0] || c).join('');

const cleanHeading = (line) => {
  let h = line.trim();
  // „P R O F I L“ → „PROFIL“
  if (/^(?:\S\s){2,}\S$/.test(h)) h = h.replace(/\s/g, '');
  // „PROJECTS (OPTIONAL)“, „Jazyky (volitelné)“ → poznámka v závorce se ignoruje
  h = h.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ');
  return normalize(h)
    .replace(/[:•·|_*#=.\u2013\u2014]+/g, ' ')
    .replace(/(^|\s)-+(\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const detectHeading = (line) => {
  const raw = line.trim();
  if (!raw || raw.length > 50 || /\d{3,}/.test(raw) || raw.includes('@')) return null;
  const h = cleanHeading(raw);
  if (!h || wordCount(h) > 6) return null;
  if (HEADING_LOOKUP.has(h)) return HEADING_LOOKUP.get(h);
  // „Vzdělání a kurzy“, „Skills & Tools“ → podle první části
  const first = h.split(/\s*(?:&|\/|,|\+)\s*|\s+(?:a|and|und|i|y|et|e|oraz)\s+/)[0].trim();
  if (first !== h && HEADING_LOOKUP.has(first)) return HEADING_LOOKUP.get(first);
  // Překlepy („Pracovni zkusenosit“, „EXPERIANCE“) – jen u řádků, které vypadají jako nadpis
  const headingLike = raw === raw.toUpperCase() || /:\s*$/.test(raw) || wordCount(h) <= 3;
  if (headingLike) {
    const fuzzy = fuzzyFind(h, HEADING_KEYS) || (first !== h ? fuzzyFind(first, HEADING_KEYS) : null);
    if (fuzzy) return HEADING_LOOKUP.get(fuzzy);
  }
  return null;
};

// ---------- Data ----------

const YEAR_RE = /(19[5-9]\d|20[0-4]\d)/;
const POINT_RE = new RegExp(
  [
    `\\b(\\d{1,2})\\s*[./]\\s*(?:\\d{1,2}\\s*[./]\\s*)?${YEAR_RE.source}\\b`, // 05/2020, 1.5.2020, 05.2020
    `\\b${YEAR_RE.source}\\s*[-/.]\\s*(0?[1-9]|1[0-2])(?![\\d.])`, // 2020-05
    `\\b([a-z]{3,12})\\.?\\s*${YEAR_RE.source}\\b`, // květen 2020, May 2020
    `\\b${YEAR_RE.source}\\b`, // 2020
  ].join('|'),
  'g',
);
const PRESENT_RE = new RegExp(`(^|[^a-z])(${PRESENT_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\']/g, '\\$&')).join('|')})(?=$|[^a-z])`);

const pad = (n) => String(n).padStart(2, '0');
const MONTH_KEYS = Object.keys(MONTHS).filter((w) => w.length >= 5);
const PRESENT_KEYS = PRESENT_WORDS.filter((w) => w.length >= 5 && !w.includes(' '));

const findDatePoints = (folded) => {
  const lower = folded.toLowerCase();
  const points = [];
  POINT_RE.lastIndex = 0;
  let m;
  while ((m = POINT_RE.exec(lower)) !== null) {
    let year;
    let month = null;
    let start = m.index;
    if (m[2]) {
      year = Number(m[2]);
      const mm = Number(m[1]);
      // „1.5.2020“ – měsíc je prostřední číslo
      const inner = m[0].match(/^\s*\d{1,2}\s*[./]\s*(\d{1,2})\s*[./]/);
      month = inner ? Number(inner[1]) : mm;
    } else if (m[3]) {
      year = Number(m[3]);
      month = Number(m[4]);
    } else if (m[6]) {
      year = Number(m[6]);
      const word = m[5].replace(/\.$/, '');
      const mon = MONTHS[word] || MONTHS[fuzzyFind(word, MONTH_KEYS)];
      if (mon) month = mon;
      else start = m.index + m[0].lastIndexOf(m[6]);
    } else {
      year = Number(m[7]);
    }
    if (month !== null && (month < 1 || month > 12)) month = null;
    points.push({ start, end: m.index + m[0].length, value: month ? `${year}-${pad(month)}` : `${year}` });
  }
  return points;
};

const BULLET_RE = /^\s*[•·▪●○◦►✓✔➢➤■□◆♦→*\u2013\u2014-]\s*/;
const isBullet = (line) => BULLET_RE.test(line) && !/^\s*[-\u2013\u2014]\s*\d/.test(line);
const stripBullet = (line) => line.replace(BULLET_RE, '').trim();

/** Najde v řádku časové období. Vrací { start, end, rest } nebo null. */
export const parseDateLine = (line) => {
  if (isBullet(line)) return null;
  // Šablona s doplňovacími poli: „[Month Year] – [Present / Month Year]“
  const placeholder = line.trim().match(/^(\[[^\]]{2,40}\])\s*[-\u2013\u2014]\s*(\[[^\]]{2,40}\])$/);
  if (placeholder) return { start: placeholder[1], end: placeholder[2], rest: '' };
  const folded = fold(line);
  const points = findDatePoints(folded);
  if (!points.length) return null;

  const lower = folded.toLowerCase();
  const first = points[0];
  let endValue = '';
  let spanEnd = first.end;
  const second = points[1];
  const between = second ? lower.slice(first.end, second.start) : '';
  if (second && /^[\s\-\u2013\u2014/~.:,]*(?:do|to|until|till|bis|az|-|do)?[\s\-\u2013\u2014/~.:,]*$/.test(between) && between.length <= 6) {
    endValue = second.value;
    spanEnd = second.end;
  } else {
    const after = lower.slice(first.end, first.end + 20);
    const p = after.match(PRESENT_RE);
    if (p && /^[\s\-\u2013\u2014/~.:,]*(?:do|to|until|bis|az)?[\s\-\u2013\u2014/~.:,]*$/.test(after.slice(0, p.index + p[1].length))) {
      endValue = PRESENT_LABEL;
      spanEnd = first.end + p.index + p[0].length;
    } else {
      // Překlep ve slově „současnost / present“ („soucastnost“, „presnet“)
      const w = after.match(/^([\s\-\u2013\u2014/~.:,]*(?:do|to|until|bis|az)?[\s\-\u2013\u2014/~.:,]*)([a-z']{5,})/);
      if (w && /[-\u2013\u2014]|do|to|bis|az/.test(w[1]) && fuzzyFind(w[2], PRESENT_KEYS)) {
        endValue = PRESENT_LABEL;
        spanEnd = first.end + w[0].length;
      }
    }
  }
  // „od 2019“, „seit 2019“, „since 2019“ – začátek bez konce znamená trvající
  const before = lower.slice(Math.max(0, first.start - 6), first.start);
  let spanStart = first.start;
  const sinceMatch = before.match(/(od|seit|since|from|depuis|desde|dal|dal)\s*$/);
  if (!endValue && sinceMatch) {
    endValue = PRESENT_LABEL;
    spanStart = first.start - sinceMatch[0].length;
  }

  const rest = (line.slice(0, spanStart) + ' ' + line.slice(spanEnd))
    .replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/^[\s|,;:\-\u2013\u2014(]+|[\s|,;:\-\u2013\u2014)]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Datum musí být na kraji řádku, nebo musí být řádek krátký – jinak jde o běžnou větu s rokem
  const atEdge = spanStart <= 2 || spanEnd >= line.length - 2;
  if (!atEdge && wordCount(rest) > 8) return null;
  if (wordCount(rest) > 14) return null;

  const single = !endValue && points.length === 1;
  return { start: single ? first.value : first.value, end: endValue, rest };
};

// ---------- Osobní údaje ----------

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(?:\+|00)?\(?\d[\d\s()./-]{7,}\d/g;
const URL_RE = /((?:https?:\/\/|www\.)[^\s,;|<>"']+|(?:linkedin\.com|github\.com|gitlab\.com|behance\.net|dribbble\.com|stackoverflow\.com|xing\.com)\/[^\s,;|<>"']+)/gi;

const LINK_TYPES = [
  [/linkedin\./i, 'LinkedIn', '#0a66c2'],
  [/github\./i, 'GitHub', '#111827'],
  [/gitlab\./i, 'GitLab', '#fc6d26'],
  [/behance\./i, 'Behance', '#1769ff'],
  [/dribbble\./i, 'Dribbble', '#ea4c89'],
  [/xing\./i, 'XING', '#026466'],
  [/stackoverflow\./i, 'Stack Overflow', '#f48024'],
];

const LABEL_PREFIX_RE = /^(e-?mail|email|tel\.?|telefon|telefonn[ií] [cč][ií]slo|mobil|mobile|phone|handy|tel[eé]fono|web|www|linkedin|github|portfolio)\s*[:.]\s*/i;
const ADDRESS_LABEL_RE = /^(adresa|bydli[sš]t[eě]|trval[eé] bydli[sš]t[eě]|address|anschrift|adres|adresse|direcci[oó]n|indirizzo|wohnort|location|lokalita|m[ií]sto)\s*[:.]\s*(.+)$/i;
const NAME_LABEL_RE = /^(jm[eé]no a p[rř][ií]jmen[ií]|jm[eé]no|meno a priezvisko|meno|name|full name|imi[eę] i nazwisko|nom|nombre|nome)\s*[:.]\s*(.+)$/i;
const TITLE_LABEL_RE = /^(pozice|pracovn[ií] pozice|position|job title|titel|stanowisko|poste|puesto)\s*[:.]\s*(.+)$/i;
const OTHER_LABEL_RE = /^(datum narozen[ií]|narozen[aý]?|date of birth|birth ?date|geburtsdatum|geboren|data urodzenia|st[aá]tn[ií] (ob[cč]anstv[ií]|p[rř][ií]slu[sš]nost)|nationality|staatsangeh[oö]rigkeit|rodinn[yý] stav|marital status|familienstand|[rř]idi[cč]sk[yý] pr[uů]kaz|driving licen[cs]e|f[uü]hrerschein)\b/i;

const countDigits = (s) => (s.match(/\d/g) || []).length;

const findPhone = (text) => {
  PHONE_RE.lastIndex = 0;
  let m;
  while ((m = PHONE_RE.exec(text)) !== null) {
    const digits = countDigits(m[0]);
    // 9–15 číslic, a nesmí to být dvojice roků (2018 – 2020)
    if (digits >= 9 && digits <= 15 && !/^(19|20)\d\d\s*[-–]\s*(19|20)\d\d$/.test(m[0].trim())) return m[0].trim();
  }
  return '';
};

const titleCase = (s) => (s === s.toUpperCase() && /[A-ZÁ-Ž]/.test(s)
  ? s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (all, sep, ch) => sep + ch.toUpperCase())
  : s);

const isNameLike = (line) => {
  const s = line.trim();
  if (!s || s.length > 45 || /[\d@/:|]/.test(s)) return false;
  const words = s.split(/\s+/);
  if (words.length < 2 || words.length > 4) return false;
  if (detectHeading(s) || DOC_TITLES.has(cleanHeading(s))) return false;
  return words.every((w) => /^(\p{Lu}[\p{L}'’.-]*|(Ing|Mgr|Bc|MUDr|JUDr|PhDr|RNDr|PhD|Dr|Prof|doc|MBA|MSc|BSc)\.?,?)$/u.test(w));
};

const DEGREE_RE = /^(Ing|Mgr|Bc|MUDr|JUDr|PhDr|RNDr|PhD|Dr|Prof|doc|MBA|MSc|BSc|DiS)\.?,?$/i;

const splitName = (full) => {
  const words = titleCase(full.trim()).split(/\s+/).filter((w) => !DEGREE_RE.test(w));
  if (words.length < 2) return { firstName: words[0] || '', lastName: '' };
  return { firstName: words.slice(0, -1).join(' '), lastName: words[words.length - 1] };
};

// „e-mail | telefon | město“ → samostatné části
const splitContactLine = (line) => line.split(/\s+[|•·▪]\s+|\s*\|\s*/).map((s) => s.trim()).filter((s) => s && !/^[|•·▪]$/.test(s));

// „Brno, Česko“, „City, Country“, „Praha 4“ – vypadá jako místo, ne jako pracovní pozice
const isPlaceLike = (line) => wordCount(line) <= 5
  && (/^\p{Lu}[\p{L}.' -]*,\s*\p{Lu}[\p{L}.' -]*$/u.test(line.trim()) || /\b\d{3}\s?\d{2}\b/.test(line));

const parsePersonal = (rawHeaderLines, rawContactLines, fullText) => {
  const headerLines = rawHeaderLines.flatMap(splitContactLine);
  const contactLines = rawContactLines.flatMap(splitContactLine);
  const personal = { firstName: '', lastName: '', title: '', email: '', phone: '', address: '', summary: '' };
  const emailMatch = fullText.match(EMAIL_RE);
  if (emailMatch) personal.email = emailMatch[0];
  personal.phone = findPhone([...headerLines, ...contactLines].join('\n')) || '';

  const links = [];
  const seen = new Set();
  [...headerLines, ...contactLines, fullText].join('\n').replace(URL_RE, (url) => {
    const clean = url.replace(/[.,)]+$/, '');
    const key = clean.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '').toLowerCase();
    if (seen.has(key)) return url;
    seen.add(key);
    const type = LINK_TYPES.find(([re]) => re.test(clean));
    links.push({ id: nextId(), label: type ? type[1] : 'Web', url: clean.replace(/^https?:\/\//i, ''), color: type ? type[2] : '#059669' });
    return url;
  });

  const candidates = [];
  [...headerLines, ...contactLines].forEach((raw) => {
    const line = raw.trim();
    let m;
    if ((m = line.match(NAME_LABEL_RE))) {
      Object.assign(personal, splitName(m[2]));
      return;
    }
    if ((m = line.match(TITLE_LABEL_RE))) {
      personal.title = m[2].trim();
      return;
    }
    if ((m = line.match(ADDRESS_LABEL_RE))) {
      personal.address = m[2].trim();
      return;
    }
    if (OTHER_LABEL_RE.test(line)) return;
    const stripped = line.replace(LABEL_PREFIX_RE, '');
    if (EMAIL_RE.test(stripped) || URL_RE.test(stripped)) {
      URL_RE.lastIndex = 0;
      return;
    }
    URL_RE.lastIndex = 0;
    if (findPhone(stripped) && countDigits(stripped) >= stripped.replace(/\s/g, '').length * 0.5) return;
    candidates.push({ line, fromHeader: headerLines.includes(raw) });
  });

  let nameIndex = -1;
  if (!personal.firstName) {
    nameIndex = candidates.findIndex((c) => c.fromHeader && isNameLike(c.line));
    if (nameIndex >= 0) Object.assign(personal, splitName(candidates[nameIndex].line));
  }

  const used = new Set(nameIndex >= 0 ? [nameIndex] : []);
  if (!personal.title && nameIndex >= 0) {
    const next = candidates.findIndex((c, i) => i > nameIndex && c.fromHeader && wordCount(c.line) <= 8 && !isPlaceLike(c.line)
      && !/\d{3}/.test(c.line) && !(/,/.test(c.line) && /\d/.test(c.line)));
    if (next >= 0 && next <= nameIndex + 2) {
      personal.title = candidates[next].line.replace(/^[|•·\-–\s]+|[|•·\-–\s]+$/g, '');
      used.add(next);
    }
  }

  if (!personal.address) {
    const addrIndex = candidates.findIndex((c, i) => !used.has(i) && wordCount(c.line) <= 10
      && (/\b\d{3}\s?\d{2}\b/.test(c.line) || /\b\d{4,5}\b\s+\p{Lu}/u.test(c.line) || (c.line.includes(',') && wordCount(c.line) <= 6)));
    if (addrIndex >= 0) {
      personal.address = candidates[addrIndex].line;
      used.add(addrIndex);
    }
  }

  // Delší souvislý text v hlavičce bývá krátké představení
  const summaryLines = candidates.filter((c, i) => !used.has(i) && c.fromHeader && wordCount(c.line) >= 12).map((c) => c.line);
  personal.summary = summaryLines.join(' ');

  return { personal, customLinks: links };
};

// ---------- Zkušenosti a vzdělání ----------

const splitCombined = (text, hintRe) => {
  const parts = text.split(/\s+[|\u2013\u2014@]\s+|\s+-\s+|\s+(?:at|bei|chez|presso|w firmie)\s+(?=\p{Lu})/u).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts.slice(1).join(', ')];
  const comma = text.split(/,\s+/);
  if (comma.length === 2 && comma.some((p) => hintRe.test(p))) return comma.map((s) => s.trim());
  return [text.trim()];
};

const groupEntries = (lines, hintRe) => {
  const entries = [];
  let cur = null;
  const newEntry = () => {
    cur = { headers: [], dates: null, body: [], bullets: [] };
    entries.push(cur);
    return cur;
  };
  const firstLine = lines.find((l) => l !== '');
  const dateFirst = !!firstLine && !!parseDateLine(firstLine);
  // Začíná na řádku i nový záznam? Ano, pokud do dvou řádků následuje datum.
  // Když je ale hned další řádek „Pozice – Firma“, začíná záznam až tam a řádek i patří k předchozímu.
  const nextDateWithin = (i) => {
    for (let j = i + 1; j <= i + 2 && j < lines.length; j += 1) {
      if (lines[j] === '' || isBullet(lines[j])) return false;
      if (parseDateLine(lines[j])) {
        return !(j === i + 2 && splitCombined(lines[i + 1], hintRe).length === 2);
      }
    }
    return false;
  };

  let afterBlank = false;
  lines.forEach((line, i) => {
    // Prázdný řádek odděluje záznamy (důležité hlavně u CV bez letopočtů)
    if (line === '') {
      afterBlank = true;
      return;
    }
    const startsAfterBlank = afterBlank;
    afterBlank = false;
    if (isBullet(line)) {
      if (!cur) newEntry();
      const text = stripBullet(line);
      if (text) cur.bullets.push(text);
      return;
    }
    const dates = parseDateLine(line);
    if (dates) {
      const attach = !dateFirst && cur && !cur.dates && cur.headers.length > 0
        && cur.body.length === 0 && cur.bullets.length === 0;
      if (!attach) newEntry();
      cur.dates = dates;
      // „2020 – 2023 Pozice, Firma“ – název a firma jsou rovnou na řádku s datem
      if (dates.rest) cur.headers.push(...splitCombined(dates.rest, hintRe));
      return;
    }
    const words = wordCount(line);
    if (!cur || (startsAfterBlank && !dateFirst && words <= 12
      && (cur.body.length || cur.bullets.length || cur.headers.length >= 2 || cur.dates))) {
      newEntry().headers.push(...splitCombined(line, hintRe));
      return;
    }
    if (!dateFirst && cur.dates && words <= 12 && nextDateWithin(i)
      && (cur.body.length || cur.bullets.length || cur.headers.length >= 2)) {
      newEntry().headers.push(...splitCombined(line, hintRe));
      return;
    }
    const sentence = /[.!]$/.test(line) && words >= 6;
    if (!sentence && cur.headers.length < 2 && words <= 12 && cur.body.length === 0 && cur.bullets.length === 0) {
      // „Pozice – Firma“ na jednom řádku vyplní rovnou obě pole
      if (cur.headers.length === 0) cur.headers.push(...splitCombined(line, hintRe));
      else cur.headers.push(line);
      return;
    }
    cur.body.push(line);
  });
  return entries.filter((e) => e.headers.length || e.dates);
};

const toHeaderPair = (headers, hintRe) => {
  // „Firma | Město, Země“ → město se do názvu firmy nepřebírá
  if (headers.length >= 2) return [headers[0], headers[1].split(/\s+\|\s+/)[0]];
  if (headers.length === 1) {
    const parts = splitCombined(headers[0], hintRe);
    return [parts[0], parts[1] || ''];
  }
  return ['', ''];
};

const parseExperience = (lines) => groupEntries(lines, COMPANY_HINTS).map((e) => {
  let [title, company] = toHeaderPair(e.headers, COMPANY_HINTS);
  if (COMPANY_HINTS.test(title) && !COMPANY_HINTS.test(company)) [title, company] = [company, title];
  return {
    id: nextId(),
    title,
    company,
    startDate: e.dates ? e.dates.start : '',
    endDate: e.dates ? e.dates.end : '',
    description: e.body.join(' '),
    achievements: e.bullets.map((name) => ({ id: nextId(), name })),
  };
});

const parseEducation = (lines) => groupEntries(lines, SCHOOL_HINTS).map((e) => {
  let [degree, school] = toHeaderPair(e.headers, SCHOOL_HINTS);
  if (SCHOOL_HINTS.test(degree) && !SCHOOL_HINTS.test(school)) [degree, school] = [school, degree];
  return {
    id: nextId(),
    degree,
    school,
    startDate: e.dates ? e.dates.start : '',
    endDate: e.dates ? e.dates.end : '',
    description: e.body.join(' '),
    achievements: e.bullets.map((name) => ({ id: nextId(), name })),
  };
});

// ---------- Dovednosti, jazyky, kurzy ----------

// Rozdělí řádek podle čárek apod., ale ne uvnitř závorek
const splitItems = (line) => {
  const items = [];
  let depth = 0;
  let buf = '';
  for (const ch of line) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && /[,;|•·▪●]/.test(ch)) {
      items.push(buf);
      buf = '';
    } else buf += ch;
  }
  items.push(buf);
  return items.map((s) => s.trim()).filter(Boolean);
};

const parseLevel = (text) => {
  const norm = normalize(text);
  let m;
  if ((m = norm.match(/(\d{1,3})\s*%/))) return { level: Math.min(100, Number(m[1])), match: m[0] };
  if ((m = norm.match(/(\d+(?:[.,]5)?)\s*\/\s*(5|10)\b/))) {
    return { level: Math.round((parseFloat(m[1].replace(',', '.')) / Number(m[2])) * 100), match: m[0] };
  }
  const stars = text.match(/[★●⬤■]+[☆○◯□]*/);
  if (stars) {
    const full = (stars[0].match(/[★●⬤■]/g) || []).length;
    const total = stars[0].length;
    if (total >= 3) return { level: Math.round((full / total) * 100), match: stars[0], raw: true };
  }
  if ((m = norm.match(/\b([abc][12])\b/))) return { level: CEFR_LEVELS[m[1]], match: m[0] };
  const word = LEVEL_WORDS.find(([re]) => re.test(norm));
  if (word) return { level: word[1], match: norm.match(word[0])[0] };
  return null;
};

const removeAt = (text, match, raw) => {
  if (!match) return text;
  if (raw) return text.replace(match, ' ');
  // Odstraní nalezený výraz (porovnáním na normalizované kopii se stejnou délkou)
  const idx = fold(text).toLowerCase().indexOf(match);
  return idx < 0 ? text : text.slice(0, idx) + ' ' + text.slice(idx + match.length);
};

const parseSkills = (lines, defaultLevel = 70) => {
  const skills = [];
  const seen = new Set();
  lines.forEach((rawLine) => {
    let line = stripBullet(rawLine);
    const colon = line.match(/^([^:]{2,40}):\s*(.+)$/);
    if (colon && splitItems(colon[2]).length > 1) line = colon[2];
    splitItems(line).forEach((part) => {
      const lvl = parseLevel(part);
      // „Angličtina – C1“, „Englisch: fließend“, „Jira (pokročilý)“ → název je před oddělovačem
      const sep = /\s*[:\u2013\u2014(]\s*|\s+-\s+/;
      const base = lvl && sep.test(part) ? part.split(sep)[0] : removeAt(part, lvl && lvl.match, lvl && lvl.raw);
      let name = base
        .replace(/\(\s*[-–,]?\s*\)|\[\s*\]/g, '')
        .replace(/^[\s\-–—:]+|[\s\-–—:,(]+$/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      name = name.replace(/\(\s*$/, '').replace(/[[\]]/g, '')
        .replace(/^(e\.\s?g\.|eg\.|nap[rř]\.|z\.\s?b\.|np\.|i\.\s?e\.)\s*/i, '').trim();
      if (!name || name.length > 40 || wordCount(name) > 5) return;
      const key = name.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      skills.push({ id: nextId(), name, level: lvl ? lvl.level : defaultLevel });
    });
  });
  return skills;
};

const parseCourses = (lines) => {
  const courses = [];
  let prevBare = false;
  lines.forEach((rawLine) => {
    const bullet = isBullet(rawLine);
    const line = stripBullet(rawLine);
    const folded = fold(line);
    const years = folded.match(new RegExp(YEAR_RE.source, 'g')) || [];
    const year = years.length ? years[years.length - 1] : '';
    const rest = (year ? line.slice(0, folded.lastIndexOf(year)) + line.slice(folded.lastIndexOf(year) + 4) : line)
      .replace(/\(\s*\)/g, '').trim();
    const parts = rest.split(/\s+[|\u2013\u2014-]\s+|,\s+|\s*\(\s*|\s*\)\s*/)
      .map((s) => s.replace(/^[\s,;:\u2013\u2014-]+|[\s,;:\u2013\u2014-]+$/g, '')).filter(Boolean);
    const prev = courses[courses.length - 1];
    if (!bullet && prev && prevBare && year && wordCount(line) <= 6) {
      prev.institution = parts.join(', ');
      prev.year = year;
      prevBare = false;
      return;
    }
    if (!parts.length) return;
    courses.push({ id: nextId(), name: parts[0], institution: parts.slice(1).join(', '), year });
    prevBare = !bullet && !year && parts.length === 1;
  });
  return courses;
};

// ---------- Hlavní funkce ----------

/** Rozdělí text životopisu na sekce. */
export const splitSections = (text) => {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .flatMap((l) => l.replace(/\t/g, '   ').split(/\s{3,}/))
    .map((l) => l.replace(/\u00a0/g, ' ').trim())
    // Ozdobné oddělovače („-----“, „=====“, „* * *“) nenesou žádný obsah
    .filter((l) => !/^[\s\-=_*~•·.#|+\u2013\u2014\u2500-\u257F]{3,}$/.test(l))
    // Více prázdných řádků za sebou = jeden oddělovač
    .filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== ''));

  const buckets = { header: [], summary: [], experience: [], education: [], skills: [], languages: [], courses: [], contact: [], ignore: [] };
  const found = new Set();
  let current = 'header';
  lines.forEach((line) => {
    if (line === '') {
      buckets[current].push('');
      return;
    }
    if (current === 'header' && DOC_TITLES.has(cleanHeading(line))) return;
    const heading = detectHeading(line);
    if (heading) {
      current = heading;
      found.add(heading);
      return;
    }
    const inline = line.match(/^([^:]{2,40}):\s*(.+)$/);
    if (inline) {
      const inlineHeading = detectHeading(inline[1]);
      if (inlineHeading && inlineHeading !== 'contact') {
        current = inlineHeading;
        found.add(inlineHeading);
        buckets[current].push(inline[2]);
        return;
      }
    }
    buckets[current].push(line);
  });
  return { buckets, found };
};

/**
 * Offline rozpoznání: z textu životopisu vrátí data pro aplikaci a zjištěný jazyk.
 */
export const parseResumeText = (text) => {
  const { buckets, found } = splitSections(text || '');
  const language = detectLanguage(text || '');
  // Prázdné řádky potřebuje jen dělení zkušeností a vzdělání na záznamy
  const nonEmpty = (arr) => arr.filter((l) => l !== '');
  ['header', 'contact', 'summary', 'skills', 'languages', 'courses'].forEach((k) => { buckets[k] = nonEmpty(buckets[k]); });
  const { personal, customLinks } = parsePersonal(buckets.header, buckets.contact, text || '');

  const summaryText = buckets.summary.map(stripBullet).join(' ').trim();
  if (summaryText) personal.summary = summaryText;

  const skills = [
    ...parseSkills(buckets.skills),
    ...parseSkills(buckets.languages),
  ];

  return {
    language,
    sectionsFound: [...found],
    data: {
      personal: { ...personal, photo: '' },
      customLinks,
      experience: parseExperience(buckets.experience),
      education: parseEducation(buckets.education),
      skills,
      courses: parseCourses(buckets.courses),
    },
  };
};
