import fs from 'fs';
import path from 'path';
import { cleanUrl, extractJobAd, loadJobAd } from './jobAd';
import { scoreOf, gradeOf } from './score';
import { analyzeOffline } from './keywords';
import { buildChanges, applyTailoring, effectiveRequirements, cvForAI } from './tailor';
import { buildChatPrompt, parseChatAnswer } from './chat';
import { portalLinks } from './portals';
import { findJobs, rateJobs, parseListing } from './freeSearch';
import { JOBS } from '../i18n-jobs';

const cv = {
  personal: { firstName: 'Eva', lastName: 'Malá', title: 'Účetní', email: 'eva@example.com', phone: '777', address: 'Brno', photo: 'data:x', summary: 'Účetní s praxí 5 let.' },
  customLinks: [], design: { accentColor: '#000' },
  experience: [{ id: 11, title: 'Účetní', company: 'ABC s.r.o.', startDate: '2019', endDate: 'Současnost', description: 'Fakturace a mzdy.', achievements: [{ id: 1, name: 'Zkrátila uzávěrku o 2 dny' }] }],
  education: [{ id: 21, degree: 'Ekonomika', school: 'OA Brno', startDate: '2012', endDate: '2016', description: '', achievements: [] }],
  skills: [{ id: 31, name: 'Komunikace', level: 80 }, { id: 32, name: 'Excel', level: 90 }],
  courses: [],
};
const AD = `Hledáme účetní\nPožadujeme znalost účetnictví a DPH\nVýbornou znalost MS Excel\nZkušenost s fakturací\nVýhodou angličtina\n${'Nabízíme stabilní zázemí. '.repeat(10)}`;

test('odkaz: doplní https, odstraní sledování, odmítne nesmysly', () => {
  expect(cleanUrl('www.jobs.cz/rpd/1/?utm_source=x&a=1#top')).toBe('https://www.jobs.cz/rpd/1/?a=1');
  ['', 'nic', 'file:///c:/x.txt', 'javascript:alert(1)', 'dva slova.cz'].forEach((u) => expect(cleanUrl(u)).toBeNull());
});

test('inzerát z JobPosting i z obyčejné stránky', () => {
  const desc = `<p>Hledáme účetní</p><ul><li>${'Znalost DPH. '.repeat(20)}</li></ul>`;
  const ld = { '@graph': [{ '@type': 'JobPosting', title: 'Účetní', hiringOrganization: { name: 'ABC' }, description: desc }] };
  const ad = extractJobAd(`<html><body><h1>x</h1><script type="application/ld+json">${JSON.stringify(ld).replace(/<\//g, '<\\/')}</script></body></html>`);
  expect(ad).toMatchObject({ title: 'Účetní', company: 'ABC' });
  expect(ad.text).toMatch(/^Hledáme účetní\n- Znalost DPH/);
  const plain = extractJobAd(`<body><nav>Menu</nav><main><h1>Řidič</h1><p>${'Jezdíme po celé Evropě. '.repeat(20)}</p></main><script>zlo()</script></body>`);
  expect(plain.title).toBe('Řidič');
  expect(plain.text).not.toMatch(/Menu|zlo/);
});

test('inzerát se načte přes desktopovou aplikaci, jinak poradí vložit text', async () => {
  window.cvDesktop = { fetchJobAd: jest.fn().mockResolvedValue({ ok: true, html: `<main>${'Text inzerátu. '.repeat(30)}</main>` }) };
  await expect(loadJobAd('https://example.com/a')).resolves.toMatchObject({ url: 'https://example.com/a' });
  window.cvDesktop.fetchJobAd.mockResolvedValue({ ok: false });
  await expect(loadJobAd('https://example.com/a')).rejects.toThrow(/vložte ho/);
  delete window.cvDesktop;
});

test('známka a procenta', () => {
  const r = [{ importance: 'must', before: 'full', after: 'full' }, { importance: 'must', before: 'missing', after: 'missing' }, { importance: 'nice', before: 'partial', after: 'full' }];
  expect([scoreOf(r, 'before'), scoreOf(r, 'after'), scoreOf([], 'before')]).toEqual([50, 60, null]);
  expect([100, 70, 50, 30, 0].map(gradeOf)).toEqual([1, 2, 3, 4, 5]);
});

test('offline rozbor: co je v textu, doplní do dovedností; co chybí, zůstane chybět', () => {
  const plan = analyzeOffline(cv, AD);
  const status = Object.fromEntries(plan.requirements.map((r) => [r.name, [r.before, r.after]]));
  expect(status).toMatchObject({ Excel: ['full', 'full'], Fakturace: ['partial', 'full'], 'Daně / DPH': ['missing', 'missing'], 'Angličtina': ['missing', 'missing'] });
  expect(plan.requirements.find((r) => r.name === 'Angličtina').importance).toBe('nice');
  const { changes } = buildChanges(cv, plan);
  const next = applyTailoring(cv, changes, ['skills'], ['Angličtina']);
  expect(next.skills.map((s) => s.name)).toEqual(['Excel', 'Komunikace', 'Účetnictví', 'Fakturace', 'Angličtina']);
  expect(scoreOf(effectiveRequirements(plan.requirements, { anyAccepted: false, confirmed: [] }), 'after')).toBe(scoreOf(plan.requirements, 'before'));
});

test('neměnné údaje zůstanou, i kdyby je AI poslala jinak; vymyšlená čísla se zahodí', () => {
  const plan = {
    requirements: [], title: 'Samostatná účetní', summary: 'Účetní s praxí 12 let.', skillOrder: [1, 1, 99], addSkills: [],
    experience: [
      { index: 0, title: 'Ředitelka', company: 'Jiná', startDate: '1990', description: 'Vedení fakturace a mezd.', achievements: ['Zkrátila uzávěrku o 2 dny'] },
      { index: 7, description: 'x', achievements: [] },
    ],
  };
  const { changes, rejected } = buildChanges(cv, plan);
  expect(rejected).toBe(1);
  expect(changes.map((c) => c.key)).toEqual(['title', 'exp-11', 'skills']);
  const next = applyTailoring(cv, changes, changes.map((c) => c.key), []);
  expect(next.personal).toEqual({ ...cv.personal, title: 'Samostatná účetní' });
  expect(next.education).toEqual(cv.education);
  expect(next.experience[0]).toMatchObject({ id: 11, title: 'Účetní', company: 'ABC s.r.o.', startDate: '2019', endDate: 'Současnost', description: 'Vedení fakturace a mezd.' });
  expect(next.skills.map((s) => s.name)).toEqual(['Excel', 'Komunikace']);
});

test('do AI se neposílá jméno, kontakt ani fotka', () => {
  expect(JSON.stringify(cvForAI(cv))).not.toMatch(/Eva|Malá|example\.com|777|data:x/);
});

test('odkazy na portály', () => {
  expect(portalLinks('účetní', 'České Budějovice', 'cs')[0].url).toBe('https://www.jobs.cz/prace/ceske-budejovice/?q%5B%5D=%C3%BA%C4%8Detn%C3%AD');
  expect(portalLinks('nurse', 'Leeds', 'en').map((p) => p.name)).toEqual(['LinkedIn', 'Indeed']);
});

test('všechny nové texty jsou přeložené do všech jazyků', () => {
  Object.entries(JOBS).forEach(([key, list]) => expect([key, list.filter(Boolean).length]).toEqual([key, 7]));
  const { ES } = require('../i18n-extra');
  ['jobs/freeSearch.js', 'jobs/chat.js', 'jobs/TailorDialog.js', 'jobs/JobSearchDialog.js', 'jobs/parts.js', 'ai/ApiKeyBox.js', 'App.js'].forEach((file) => {
    const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const used = [...src.matchAll(/\b(?:t|setBusy|Error)\('([^']+)'/g)].map((m) => m[1]);
    expect({ file, missing: used.filter((k) => !JOBS[k] && !ES[k]) }).toEqual({ file, missing: [] });
  });
});

const CARD = (id, title) => `<article class="SearchResultCard"><h2><a data-link="jd-detail" href="https://www.jobs.cz/rpd/${id}/?searchId=x&amp;rps=233"> ${title} </a></h2><span class="Tag Tag--success">50 000 Kč</span>
  <footer><ul><li class="SearchResultCard__footerItem"><svg></svg> ABC s.r.o. </li><li class="SearchResultCard__footerItem">Brno</li></ul></footer></article>`;

test('výsledky z Jobs.cz a Profesia.sk', () => {
  expect(parseListing('cz', CARD(1, 'Účetní') + CARD('x" onclick="', ''), 'https://www.jobs.cz/prace/')).toEqual([
    { url: 'https://www.jobs.cz/rpd/1/', title: 'Účetní', company: 'ABC s.r.o.', location: 'Brno', note: '50 000 Kč', source: 'Jobs.cz' },
  ]);
  const row = `<ul><li class="list-row"><h2><a href="/praca/abc/O12?search_id=9"><span class='title'>Účtovník</span></a></h2><span class='employer'>ABC</span><span class='job-location'>Košice (Pozícia z domu)</span></li></ul>`;
  expect(parseListing('sk', row, 'https://www.profesia.sk/praca/kosice/')[0]).toMatchObject({ url: 'https://www.profesia.sk/praca/abc/O12', title: 'Účtovník', company: 'ABC', location: 'Košice' });
});

test('hledání bez klíče: EURES a portál, region podle města, neznámá oblast', async () => {
  const place = { properties: { countrycode: 'CZ', name: 'Brno', type: 'city' }, geometry: { coordinates: [16.6, 49.2] } };
  const fetchJson = jest.fn(async (url, body) => {
    if (url.includes('/api?q=')) return { ok: true, data: { features: url.includes('Brno') ? [place] : [{ ...place, properties: { countrycode: 'CZ', name: 'Jinde' } }] } };
    if (url.includes('/id/nuts')) return { ok: true, data: [{ attributes: { nuts_id: 'CZ064' } }] };
    return { ok: true, data: { jvs: body.keywords[0].keyword === 'react' ? [] : [
      { id: 'a b=', title: 'Účetní, Účetní všeobecní', description: 'DPH, Excel, <a href="x">fakturace</a>', employer: { name: 'Obec' }, locationMap: { CZ: ['CZ064'] } },
      { id: 'c', title: 'Řidič, Řidiči tahačů', description: 'Excel', employer: null, locationMap: null },
    ] } };
  });
  const fetchJobAd = jest.fn(async (url) => (url.includes('/prace/') ? { ok: true, html: CARD(1, 'Mzdová účetní') } : { ok: false }));
  window.cvDesktop = { fetchJobAd, fetchJson };
  const jobs = await findJobs({ country: 'cz', keywords: 'účetní, react', area: 'Brno' });
  expect(jobs.map((j) => j.title)).toEqual(['Mzdová účetní', 'Účetní', 'Řidič']);
  expect(jobs[1]).toMatchObject({ url: 'https://europa.eu/eures/portal/jv-se/jv-details/a%20b%3D?lang=en', company: 'Obec', location: 'Jihomoravský kraj', text: 'DPH, Excel, fakturace' });
  expect(fetchJson.mock.calls.filter(([, b]) => b).map(([, b]) => b.locationCodes[0])).toEqual(['cz064', 'cz064', 'cz06', 'cz0', 'cz']);
  expect(fetchJobAd).toHaveBeenCalledWith(expect.stringContaining('/prace/brno/'), { followRedirects: false });
  const rated = await rateJobs(cv, jobs);
  expect(rated[0].requirements).toEqual([]);
  expect(scoreOf(rated[1].requirements, 'after')).toBeGreaterThan(scoreOf(rated[2].requirements, 'after'));
  expect(JSON.stringify([fetchJson.mock.calls, fetchJobAd.mock.calls])).not.toMatch(/Eva|Malá|ABC/);
  await expect(findJobs({ country: 'cz', keywords: 'x', area: 'Nesmyslov' })).rejects.toThrow('oblast');
  delete window.cvDesktop;
});

test('obor pozice rozhoduje víc než obecné dovednosti', () => {
  const field = (title) => analyzeOffline(cv, 'Excel', title).requirements.find((r) => r.fixed);
  expect(field('Accountant (m/f)').before).toBe('full');
  expect(field('Store manager').before).toBe('missing');
  expect(analyzeOffline(cv, 'Čeština podmínkou').requirements.find((r) => r.name === 'Čeština').before).toBe('full');
  expect(scoreOf(analyzeOffline(cv, 'Excel', 'Store manager').requirements, 'after')).toBeLessThan(50);
});

test('EURES: širší region se zúží zpátky na zadané město', async () => {
  const job = (id, code) => ({ id, title: `Job ${id}`, description: '', locationMap: { DE: [code] } });
  window.cvDesktop = {
    fetchJobAd: jest.fn(),
    fetchJson: async (url, body) => {
      if (url.includes('/api?q=')) return { ok: true, data: { features: [{ properties: { countrycode: 'DE', name: 'München' }, geometry: { coordinates: [11, 48] } }] } };
      if (url.includes('/id/nuts')) return { ok: true, data: [{ attributes: { nuts_id: 'DE212' } }] };
      return { ok: true, data: { jvs: body.locationCodes[0] === 'de2' ? [job('a', 'DE254'), job('b', 'DE212'), job('c', null), { ...job('d', null), description: 'Büro in München' }] : [] } };
    },
  };
  expect((await findJobs({ country: 'de', keywords: 'x', area: 'München' })).map((j) => j.title)).toEqual(['Job b', 'Job d']);
  delete window.cvDesktop;
});

const twoJobs = {
  ...cv,
  personal: { ...cv.personal, summary: 'Jsem účetní s praxí 5 let. Ráda cestuji. Ovládám fakturaci.' },
  experience: [
    { ...cv.experience[0], description: 'Zajišťovala jsem chod kanceláře. Vedla jsem fakturaci a DPH.', achievements: [{ id: 1, name: 'Organizace večírků' }, { id: 2, name: 'Příprava podkladů pro DPH' }] },
    { id: 12, title: 'Asistentka', company: 'XYZ a.s.', startDate: '2016', endDate: '2019', description: 'Telefonáty. Dále jsem dělala fakturaci.', achievements: [] },
  ],
};

test('bez AI se upraví profil i popisy práce, firmy a délka zaměstnání zůstanou', () => {
  const { changes } = buildChanges(twoJobs, analyzeOffline(twoJobs, AD, 'Účetní', ['Angličtina']), ['Angličtina']);
  const next = applyTailoring(twoJobs, changes, changes.map((c) => c.key), []);
  expect(next.personal.summary).toBe('Jsem účetní s praxí 5 let. Ovládám fakturaci. Ráda cestuji. Pro tuto pozici nabízím zejména: Excel, Účetnictví, Daně / DPH, Fakturace, Angličtina.');
  expect(next.experience[0].description).toBe('Vedla jsem fakturaci a DPH. Zajišťovala jsem chod kanceláře.');
  expect(next.experience[0].achievements.map((a) => a.name)).toEqual(['Příprava podkladů pro DPH', 'Organizace večírků']);
  expect(next.experience[1]).toEqual(twoJobs.experience[1]); // navazující věty se nepřehazují
  const locked = (d) => d.experience.map(({ id, title, company, startDate, endDate }) => [id, title, company, startDate, endDate]);
  expect(locked(next)).toEqual(locked(twoJobs));
});

test('chat: zadání bez osobních údajů, odpověď projde kontrolou', () => {
  const prompt = buildChatPrompt(cv, { title: 'Účetní', company: 'Firma', text: AD });
  expect(prompt).not.toMatch(/Eva|Malá|example\.com|777|data:x/);
  const answer = (o) => `Jistě:\n\`\`\`json\n${JSON.stringify(o)}\n\`\`\`\nHotovo {}`.replace(' {}', '');
  const plan = parseChatAnswer(answer({
    summary: 'Účetní se zkušeností s fakturací.', addSkills: ['SAP', 'Mzdy'], skillOrder: [1, 'x'],
    experience: [{ index: 0, company: 'Jiná', startDate: '1999', description: 'Vedení fakturace a mezd.', achievements: ['Zkrátila uzávěrku o 2 dny'] }, { index: 'x' }],
    requirements: [{ name: 'Excel', importance: 'must', before: 'full', after: 'missing' }, { name: 'x', before: 'jo' }],
  }));
  expect(plan.requirements).toEqual([{ name: 'Excel', importance: 'must', before: 'full', after: 'full' }]);
  const { changes } = buildChanges(cv, plan);
  const next = applyTailoring(cv, changes, changes.map((c) => c.key), []);
  expect(next.experience[0]).toMatchObject({ company: 'ABC s.r.o.', startDate: '2019', endDate: 'Současnost', description: 'Vedení fakturace a mezd.' });
  expect(next.skills.map((s) => s.name)).toEqual(['Excel', 'Komunikace', 'Mzdy']);
  expect(parseChatAnswer('{“summary”: “Ahoj”}').summary).toBe('Ahoj');
  ['nic', '{}', '{"summary": 5}'].forEach((a) => expect(() => parseChatAnswer(a)).toThrow('nenašli'));
});

test('vymyšlená technologie nebo délka praxe se zahodí, potvrzená dovednost projde', () => {
  const plan = (summary) => ({ title: '', summary, experience: [], skillOrder: [], addSkills: [], requirements: [] });
  expect(buildChanges(cv, plan('Účetní se znalostí SAP.')).rejected).toBe(1);
  expect(buildChanges(cv, plan('Tvořila jsem weby v Dockeru.')).rejected).toBe(1);
  expect(buildChanges(cv, plan('Byla jsem účetní a pracovala jsem samostatně.')).rejected).toBe(0);
  expect(buildChanges(cv, plan('Účetní s desetiletou praxí.')).rejected).toBe(1);
  expect(buildChanges(cv, plan('Účetní, deset let praxe.')).rejected).toBe(1);
  expect(buildChanges(cv, plan('Účetní se znalostí SAP.'), ['SAP']).rejected).toBe(0);
});
