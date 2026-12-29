// Odkazy na pracovní portály s předvyplněným hledáním (funguje i bez AI)
import { normalize } from '../import/languages';

const INDEED = { cs: 'cz', sk: 'sk', en: 'uk', us: 'www', de: 'de', pl: 'pl', es: 'es', it: 'it', fr: 'fr' };
const slug = (s) => normalize(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const portalLinks = (keywords, area, lang) => {
  const q = encodeURIComponent(keywords.trim());
  const l = encodeURIComponent(area.trim());
  const links = [
    { name: 'LinkedIn', url: `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${l}` },
    { name: 'Indeed', url: `https://${INDEED[lang] || 'www'}.indeed.com/jobs?q=${q}&l=${l}` },
  ];
  if (lang === 'cs') links.unshift({ name: 'Jobs.cz', url: `https://www.jobs.cz/prace/${area.trim() ? `${slug(area)}/` : ''}?q%5B%5D=${q}` });
  return links;
};
