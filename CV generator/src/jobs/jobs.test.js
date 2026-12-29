import fs from 'fs';
import path from 'path';
import { cleanUrl, extractJobAd, loadJobAd } from './jobAd';
import { scoreOf, gradeOf } from './score';
import { analyzeOffline } from './keywords';
import { buildChanges, applyTailoring, effectiveRequirements, cvForAI } from './tailor';
import { portalLinks } from './portals';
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
  ['jobs/TailorDialog.js', 'jobs/JobSearchDialog.js', 'jobs/parts.js', 'ai/ApiKeyBox.js', 'App.js'].forEach((file) => {
    const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const used = [...src.matchAll(/\b(?:t|setBusy|Error)\('([^']+)'/g)].map((m) => m[1]);
    expect({ file, missing: used.filter((k) => !JOBS[k] && !ES[k]) }).toEqual({ file, missing: [] });
  });
});
