// Hledání inzerátů bez API klíče. Hlavní zdroj je EURES, oficiální portál EU s nabídkami úřadů práce i firem.
// Pro Česko a Slovensko se přidají výsledky z Jobs.cz a Profesia.sk, pokud je portál vydá.
// Síťové dotazy dělá desktopová aplikace; životopis se nikam neposílá, shoda se počítá v počítači.
import { normalize } from '../import/languages';
import { cleanUrl, extractJobAd, htmlToText, MIN_AD_LENGTH } from './jobAd';
import { analyzeOffline } from './keywords';

export const PAGE_SIZE = 10;
const EURES_LIMIT = 50;
const PORTAL_LIMIT = 10; // tyto inzeráty se načítají po jednom, ať portál nezatěžujeme
const PARALLEL = 3;
const MAX_PHRASES = 3;

export const COUNTRIES = ['at', 'be', 'bg', 'ch', 'cy', 'cz', 'de', 'dk', 'ee', 'es', 'fi', 'fr', 'gr', 'hr', 'hu', 'ie', 'is', 'it', 'li', 'lt', 'lu', 'lv', 'mt', 'nl', 'no', 'pl', 'pt', 'ro', 'se', 'si', 'sk'];
const DEFAULT_COUNTRY = { cs: 'cz', en: 'ie', us: 'ie' };
export const defaultCountry = (lang) => DEFAULT_COUNTRY[lang] || lang;
export const countryName = (code, lang) => {
  try {
    return new Intl.DisplayNames([lang === 'us' ? 'en' : lang], { type: 'region' }).of(code.toUpperCase());
  } catch {
    return code.toUpperCase();
  }
};

const REGIONS = {
  CZ010: 'Praha', CZ020: 'Středočeský kraj', CZ031: 'Jihočeský kraj', CZ032: 'Plzeňský kraj', CZ041: 'Karlovarský kraj', CZ042: 'Ústecký kraj', CZ051: 'Liberecký kraj',
  CZ052: 'Královéhradecký kraj', CZ053: 'Pardubický kraj', CZ063: 'Kraj Vysočina', CZ064: 'Jihomoravský kraj', CZ071: 'Olomoucký kraj', CZ072: 'Zlínský kraj', CZ080: 'Moravskoslezský kraj',
  SK010: 'Bratislavský kraj', SK021: 'Trnavský kraj', SK022: 'Trenčiansky kraj', SK023: 'Nitriansky kraj', SK031: 'Žilinský kraj', SK032: 'Banskobystrický kraj', SK041: 'Prešovský kraj', SK042: 'Košický kraj',
};

const OFFLINE = 'Hledání se nepodařilo. Zkontrolujte připojení a zkuste to znovu.';
export const areaSlug = (s) => normalize(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const textOf = (el) => (el?.textContent || '').replace(/[\s\u00a0\u200d]+/g, ' ').trim();
const euresCode = (country) => (country === 'gr' ? 'el' : country);

// ---------- Oblast → kód regionu (služba Evropské komise GISCO) ----------
const GISCO = 'https://gisco-services.ec.europa.eu';
// Kolik znaků kódu odpovídá celé spolkové zemi / vojvodství / regionu
const STATE_CODE_LENGTH = { de: 3, fr: 3, at: 4, pl: 4, es: 4, it: 4 };

const findRegion = async (area, country) => {
  const wanted = areaSlug(area);
  const places = await window.cvDesktop.fetchJson(`${GISCO}/api?q=${encodeURIComponent(`${area}, ${countryName(country, 'en')}`)}&limit=10`);
  if (!places.ok) throw new Error(OFFLINE);
  const place = (places.data.features || []).find(({ properties: p }) => p.countrycode?.toLowerCase() === country
    && [p.name, p.city, p.district, p.county, p.state].some((n) => n && (`-${areaSlug(n)}-`.includes(`-${wanted}-`) || `-${wanted}-`.includes(`-${areaSlug(n)}-`))));
  if (!place) throw new Error('Tuhle oblast neznáme. Zkuste nejbližší větší město.');
  const [x, y] = place.geometry.coordinates;
  const nuts = await window.cvDesktop.fetchJson(`${GISCO}/id/nuts?x=${x}&y=${y}&year=2021&geometry=N&format=json`);
  const code = nuts.ok && (nuts.data || []).map((n) => n.attributes?.nuts_id).find((n) => n?.length === 5);
  if (!code) throw new Error('Tuhle oblast neznáme. Zkuste nejbližší větší město.');
  return place.properties.type === 'state' && STATE_CODE_LENGTH[country] ? code.slice(0, STATE_CODE_LENGTH[country]) : code;
};

// ---------- EURES ----------
const searchEures = async (phrase, country, region, area) => {
  const ask = async (location, page = 1) => {
    const res = await window.cvDesktop.fetchJson('https://europa.eu/eures/api/jv-searchengine/public/jv-search/search', {
      resultsPerPage: EURES_LIMIT, page, sortSearch: 'BEST_MATCH',
      keywords: phrase.split(/\s+/).map((keyword) => ({ keyword, specificSearchCode: 'EVERYWHERE' })),
      publicationPeriod: null, occupationUris: [], skillUris: [], requiredExperienceCodes: [], positionScheduleCodes: [],
      sectorCodes: [], educationAndQualificationLevelCodes: [], positionOfferingCodes: [], locationCodes: [location.toLowerCase()],
      euresFlagCodes: [], otherBenefitsCodes: [], requiredLanguages: [], minNumberPost: null, sessionId: 'cv-generator', requestLanguage: 'en',
    });
    if (!res.ok) throw new Error(OFFLINE);
    return res.data.jvs || [];
  };
  const codesOf = (j) => Object.values(j.locationMap || {}).flat().filter(Boolean); // některé nabídky region nemají
  const within = (jobs, prefix) => jobs.filter((j) => codesOf(j).some((c) => c.startsWith(prefix)));
  const inText = (jobs) => jobs.filter((j) => !codesOf(j).length && areaSlug(`${j.title} ${j.description}`).includes(areaSlug(area)));
  let found = await ask(region || euresCode(country));
  if (!found.length && region) {
    // Každá země zná v EURES jinak velké regiony (Česko kraje, Německo spolkové země, Irsko jen celou zemi).
    // Region proto rozšiřujeme, dokud něco nenajde, a z výsledků necháme jen ty z hledané oblasti.
    const wider = [region.slice(0, 4), region.slice(0, 3), euresCode(country)].filter((c) => c.length < region.length);
    for (const code of [...new Set(wider)]) {
      // eslint-disable-next-line no-await-in-loop
      found = await ask(code);
      if (found.length) {
        // eslint-disable-next-line no-await-in-loop
        if (found.length === EURES_LIMIT) found = [found, ...await Promise.all([2, 3, 4].map((page) => ask(code, page)))].flat();
        const exact = [...within(found, region), ...inText(found)];
        found = (exact.length ? exact : within(found, region.slice(0, 4))).slice(0, EURES_LIMIT);
        break;
      }
    }
  }
  return found.map((j) => {
    const codes = codesOf(j);
    // České nabídky mají za názvem ještě úřední název profese
    const title = country === 'cz' ? String(j.title).replace(/,\s+[A-ZÁ-Ž][^,]*$/u, '') : String(j.title);
    return {
      url: `https://europa.eu/eures/portal/jv-se/jv-details/${encodeURIComponent(j.id)}?lang=en`, source: 'EURES',
      title: title.trim(), company: (j.employer?.name || '').trim(), location: [...new Set(codes.map((c) => REGIONS[c]).filter(Boolean))].slice(0, 2).join(', '),
      note: '', text: htmlToText(j.description || ''),
    };
  });
};

// ---------- Jobs.cz a Profesia.sk ----------
const PORTALS = {
  cz: {
    source: 'Jobs.cz',
    url: (q, area) => `https://www.jobs.cz/prace/${area ? `${area}/` : ''}?q%5B%5D=${encodeURIComponent(q)}`,
    parse: (doc) => [...doc.querySelectorAll('article.SearchResultCard')].map((card) => {
      const link = card.querySelector('a[data-link="jd-detail"], h2 a');
      const [company, location] = [...card.querySelectorAll('.SearchResultCard__footerItem')].map(textOf);
      return { href: link?.getAttribute('href'), title: textOf(link), company, location, note: textOf(card.querySelector('.Tag--success')) };
    }),
  },
  sk: {
    source: 'Profesia.sk',
    url: (q, area) => `https://www.profesia.sk/praca/${area ? `${area}/` : ''}?search_anywhere=${encodeURIComponent(q)}&sort_by=relevance`,
    parse: (doc) => [...doc.querySelectorAll('li.list-row')].map((row) => {
      const link = row.querySelector('h2 a');
      return {
        href: link?.getAttribute('href'), title: textOf(link), company: textOf(row.querySelector('.employer')),
        location: textOf(row.querySelector('.job-location')).replace(/\s*\(.*\)$/, ''), note: textOf(row.querySelector('.label-group .label')),
      };
    }),
  },
};

/** Z HTML stránky s výsledky udělá [{ url, title, company, location, note, source }] */
export const parseListing = (country, html, pageUrl) => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return PORTALS[country].parse(doc).flatMap(({ href, ...job }) => {
    if (!href || !job.title) return [];
    let url = null;
    try { url = cleanUrl(new URL(href, pageUrl).href); } catch { /* neplatný odkaz přeskočíme */ }
    if (!url) return [];
    const clean = new URL(url);
    ['rps', 'search_id'].forEach((p) => clean.searchParams.delete(p));
    return [{ company: '', location: '', ...job, url: clean.href, source: PORTALS[country].source }];
  });
};

const searchPortal = async (phrase, country, area) => {
  if (!PORTALS[country]) return [];
  try {
    const url = PORTALS[country].url(phrase, areaSlug(area));
    // Bez přesměrování: vedlo by na neznámou oblast nebo na stránky, které portál nechce nechat číst automaticky
    const res = await window.cvDesktop.fetchJobAd(url, { followRedirects: false });
    return res.ok ? parseListing(country, res.html, url).slice(0, PORTAL_LIMIT) : [];
  } catch {
    return []; // je to jen doplněk k EURES
  }
};

const interleave = (lists) => {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < Math.max(0, ...lists.map((l) => l.length)); i += 1) {
    lists.forEach((l) => {
      const key = l[i] && normalize(`${l[i].title}|${l[i].company}`);
      if (key && !seen.has(key)) { seen.add(key); out.push(l[i]); }
    });
  }
  return out;
};

/** Najde inzeráty. Víc pozic oddělených čárkou hledá zvlášť a výsledky spojí. */
export const findJobs = async ({ country, keywords, area }) => {
  const phrases = keywords.split(/[,;]/).map((s) => s.trim()).filter(Boolean).slice(0, MAX_PHRASES);
  const region = area.trim() ? await findRegion(area.trim(), country) : null;
  const lists = await Promise.all(phrases.flatMap((q) => [searchPortal(q, country, area), searchEures(q, country, region, area)]));
  return interleave(lists);
};

/** Doplní požadavky se známkou. Texty z EURES už máme, ostatní inzeráty se načtou. */
export const rateJobs = async (data, jobs, onProgress = () => {}) => {
  const rated = [];
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next;
      next += 1;
      const job = { ...jobs[i] };
      if (job.text === undefined) {
        try {
          // eslint-disable-next-line no-await-in-loop
          const res = await window.cvDesktop.fetchJobAd(job.url);
          const ad = res.ok && extractJobAd(res.html);
          if (ad && ad.text.length >= MIN_AD_LENGTH) job.text = ad.text;
        } catch { /* zůstane bez známky */ }
      }
      job.requirements = job.text === undefined ? [] : analyzeOffline(data, job.text, job.title).requirements;
      rated[i] = job;
      done += 1;
      onProgress(done, jobs.length);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return rated;
};
