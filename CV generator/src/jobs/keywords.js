// Offline porovnání: časté požadavky z inzerátů a jejich podoby v různých jazycích.
// Vzory se hledají v textu bez diakritiky a malými písmeny, na začátku slova.
import { normalize, detectLanguage } from '../import/languages';
import { makeT } from '../i18n';

const K = (name, pattern = '') => ({ name, re: new RegExp(`(^|[^a-z0-9])(?:${pattern || normalize(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i') });
// České a slovenské koncovky („v Dockeru“, „s Reactem“). Jen za delšími slovy, jinak by „js“ našlo i „jsem“.
const ENDING = '(?:(?<=[a-z]{4})(?:em|om|u|y|ech|ovi))?';
// Přesné slovo (krátké názvy, které jsou součástí jiných slov)
const W = (name, pattern) => ({ name, hard: true, re: new RegExp(`(^|[^a-z0-9])(?:${pattern})${ENDING}(?![a-z0-9+#])`, 'i') });

const KNOWN = [
  // IT
  W('JavaScript', 'javascript|js'), W('TypeScript', 'typescript|ts'), W('React', 'react(?:\\.?js)?'), W('Angular', 'angular'), W('Vue.js', 'vue(?:\\.?js)?'),
  W('Node.js', 'node(?:\\.?js)'), W('Java', 'java'), W('Python', 'python'), W('C#', 'c#'), W('C++', 'c\\+\\+'), W('.NET', '\\.net|dotnet'), W('PHP', 'php'),
  W('Kotlin', 'kotlin'), W('Swift', 'swift'), W('SQL', 'sql|mysql|postgresql|postgres|mssql'), W('HTML/CSS', 'html5?|css3?'), W('Git', 'git(?:u|em|hub|lab)?'),
  W('Docker', 'docker'), W('Kubernetes', 'kubernetes|k8s'), W('AWS', 'aws'), W('Azure', 'azure'), W('Linux', 'linux'), W('CI/CD', 'ci ?/ ?cd'), W('REST API', 'rest(?:ful)?(?: api)?'),
  W('Scrum / Agile', 'scrum|agile|agilni\\w*'), W('Jira', 'jira'), K('Testování softwaru', 'testovani softwaru|software test|selenium|cypress'), W('Power BI', 'power ?bi'), W('Tableau', 'tableau'),
  // Kancelář, finance
  W('Excel', 'excel\\w{0,3}'), W('MS Office', 'ms ?office|microsoft office|office 365|microsoft 365'), W('SAP', 'sap'), W('ERP', 'erp'), W('CRM', 'crm|salesforce'), W('Pohoda', 'pohod[ay]|pohode'),
  K('Účetnictví', 'ucetni|uctovni|accounting|accountant|buchhalt|ksiegow|contabil|comptab'), K('Daně / DPH', 'dph|danov\\w*|dane\\b|vat\\b|steuer|podatk'), K('Mzdy', 'mzdov|mzdy|payroll|lohnabrechnung'),
  K('Fakturace', 'faktur|invoic'), K('Controlling', 'controlling|kontroling'), K('Administrativa', 'administrativ|administration|verwaltung'),
  // Obchod, marketing, design
  K('Prodej / obchod', 'prodej|obchodni|sales|vertrieb|sprzedaz|ventas|vendit'), K('Péče o zákazníky', 'pece o zakaz|zakaznick|customer|kundenservice|obsluga klienta'), K('Vyjednávání', 'vyjednava|negotiat|verhandl'),
  K('Marketing', 'marketing'), W('SEO', 'seo'), W('PPC', 'ppc|google ads'), K('Sociální sítě', 'socialni[mc]?h? sit|social media'), K('Copywriting', 'copywrit'), W('Figma', 'figm[aeuy]'), W('Photoshop', 'photoshop|adobe'), W('UX / UI', 'ux|ui'),
  // Provoz, technika
  K('Projektové řízení', 'projektove rizeni|rizeni projekt|project manag|projektmanag|projektovy manaz'), K('Vedení týmu', 'veden\\w* (?:\\w+ )?(?:tym\\w*|lid\\w*|timu)|team lead|vest tym|leadership|fuhrung'), K('Logistika', 'logisti'), K('Skladování', 'sklad(?:ov|u|nik)|warehouse|\\blager'),
  K('Vysokozdvižný vozík', 'vysokozdviz|vzv\\b|forklift|gabelstapler'), W('AutoCAD', 'autocad'), W('SolidWorks', 'solidworks'), K('Elektrotechnika', 'elektrotech|elektrikar|vyhlask\\w* (?:50|250)|electric'), K('Svařování', 'svarec|svarov|welding|schweiss'), K('CNC', 'cnc'),
  W('Řidičský průkaz sk. B', 'ridicsk\\w* prukaz\\w*(?: sk\\w*\\.?)? ?b?|ridicak|driving licen[cs]e|fuhrerschein|prawo jazdy'),
  // Jazyky
  K('Angličtina', 'anglictin|anglick|\\baj\\b|english|englisch|angielsk|ingles|anglais'), K('Němčina', 'nemcin|nemeck|\\bnj\\b|german|deutsch|niemieck|tedesco|aleman|allemand'), K('Francouzština', 'francouz|french|franzos|francais'),
  K('Španělština', 'spanelst|spanish|spanisch|espanol'), K('Polština', 'polstin|polish|polnisch|jezyk polski'), K('Ruština', 'rustin|russian|russisch'), K('Čeština', 'cestin|czech|tschechisch'),
  // Měkké dovednosti
  K('Komunikace', 'komunikativ|komunikacn|komunikace|communicat|kommunikat'), K('Týmová práce', 'tymov|teamwork|team player|teamfahig|praca zespolowa'), K('Samostatnost', 'samostatn|independen|selbst(?:st)?andig|samodzieln'), K('Spolehlivost', 'spolehliv|reliab|zuverlassig'),
  K('Organizační schopnosti', 'organizacn|organisation|organizational|organizacyjn'), K('Analytické myšlení', 'analytick|analytical|analytisch|analityczn'), K('Časová flexibilita', 'casova flexibil|flexibilit|flexibel'),
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const mentions = (haystack, term) => {
  const n = normalize(term).trim();
  return n.length > 1 && new RegExp(`(^|[^a-z0-9])${esc(n)}(?![a-z0-9+#])`).test(haystack);
};

const cvBodyText = (data) => normalize([
  data.personal.title, data.personal.summary,
  ...data.experience.flatMap((e) => [e.title, e.description, ...(e.achievements || []).map((a) => a.name)]),
  ...data.education.flatMap((e) => [e.degree, e.description, ...(e.achievements || []).map((a) => a.name)]),
  ...data.courses.map((c) => c.name),
].filter(Boolean).join('\n'));

const rawCvText = (data) => [data.personal.title, data.personal.summary, ...[...data.experience, ...data.education]
  .flatMap((e) => [e.title, e.degree, e.description, ...(e.achievements || []).map((x) => x.name)])].join(' ');

// Obory: názvy pozic, které znamenají totéž i v jiných jazycích
const FIELDS = [
  'softwar|developer|vyvojar|programat|frontend|front-end|backend|back-end|full ?-?stack|entwickler|desarrollador|sviluppat|developpeur',
  'ucetn|uctovn|accountant|accounting|buchhalt|ksiegow|contab|comptab', 'mzdov|payroll|lohnbuch', 'ridic|vodic|driver|fahrer|kierowc|conduct|autist|chauffeur|conducent',
  'sklad|warehouse|lager|magazyn|almacen|magazzin|magasin', 'prodava|prodej|predava|predaj|sales|verkauf|sprzeda|vended|venta|vendit|vendeu|store|obchod', 'kuchar|cook|chef de cuisine|koch\\b|kucharz|cociner|cuoco|cuisinier',
  'cisni|servir|waiter|kellner|kelner|camarer|cameriere|serveur', 'zdravotni sestr|vseobecna sestr|nurse|krankenpfleg|pielegniar|enfermer|infermier|infirmier', 'ucitel|teacher|lehrer|nauczyciel|profesor|insegnant|enseignant',
  'elektri|electric|elettric', 'svarec|zvarac|welder|schweiss|spawacz|soldador|saldator|soudeur', 'zedni|murar|bricklay|maurer|albanil|murator|macon', 'marketing', 'graf[ik]|designer', 'uklid|uprat|cleaner|reinig|sprzata|limpiez|pulizi|nettoy',
  'tester|quality engineer|test automation|qa\\b', 'personalist|recruit|human resources|hr\\b', 'asistent|assistant|administrativ|sekretar|recepc|recepti', 'projektov\\w* manaz|project manager|projektmanager|projektleiter',
].map((p) => new RegExp(`(^|[^a-z0-9])(?:${p})`));
const TITLE_NOISE = /^(senior|junior|medior|hlavni|samostatn|vedouci|pracovni|specialist|manager|manaz|referent|plny|uvazek|praha|brno|ostrava|nabor|hleda|prace|kraj|full|time|part)/;
const stems = (text) => (normalize(text).match(/[a-z]{5,}/g) || []).filter((w) => !TITLE_NOISE.test(w)).map((w) => w.slice(0, 6));

/** Odpovídá obor pozice tomu, co uchazeč dělal? Přeformulováním se změnit nedá, proto before = after. */
const fieldRequirement = (data, adTitle) => {
  const title = normalize(adTitle);
  const wanted = stems(adTitle);
  const fields = FIELDS.filter((re) => re.test(title));
  if (!fields.length && !wanted.length) return null;
  const matches = (text) => {
    const own = stems(text);
    return fields.some((re) => re.test(normalize(text))) || (!fields.length && wanted.some((w) => own.includes(w)));
  };
  const titles = [data.personal.title, ...data.experience.map((e) => e.title)].filter(Boolean).join('\n');
  const status = matches(titles) ? 'full' : matches(cvBodyText(data)) ? 'partial' : 'missing';
  return { name: 'Obor a pozice', importance: 'key', before: status, after: status, fixed: true };
};

const NICE_RE = /vyhod|nice to have|bonus|plus(?:em)?\b|advantage|von vorteil|mile widzian|vitan/;

/**
 * Offline rozbor: požadavky z inzerátu a jestli je životopis obsahuje.
 * full = je mezi dovednostmi, partial = je jen v textu (po úpravě se doplní mezi dovednosti), missing = chybí.
 */
/** Konkrétní technologie a nástroje v textu, které životopis nikde nemá – znak vymyšlené dovednosti. */
export const inventedSkills = (data, text) => {
  const own = `${normalize(data.skills.map((s) => s.name).join('\n'))}\n${cvBodyText(data)}`;
  const norm = normalize(text);
  return KNOWN.filter((k) => k.hard && k.re.test(norm) && !k.re.test(own)).map((k) => k.name);
};

/** Dokládá životopis dovednost, kterou chce AI přidat do seznamu? */
export const hasEvidence = (data, name) => {
  const own = `${normalize(data.skills.map((s) => s.name).join('\n'))}\n${cvBodyText(data)}`;
  const norm = normalize(name);
  if (mentions(own, name) || KNOWN.some((k) => k.re.test(norm) && k.re.test(own))) return true;
  const words = (norm.match(/[a-z]{4,}/g) || []).map((w) => w.slice(0, 5));
  return words.length > 0 && words.every((w) => own.includes(w));
};

// ---------- Úprava textů bez AI ----------
// Nic se nevymýšlí: důležité věty a odrážky jdou dopředu a do profilu se doplní doložené dovednosti z inzerátu.
const OFFER = {
  cs: 'Pro tuto pozici nabízím zejména: ', sk: 'Pre túto pozíciu ponúkam najmä: ', en: 'Key strengths for this role: ', de: 'Für diese Position bringe ich insbesondere mit: ',
  pl: 'Na to stanowisko oferuję przede wszystkim: ', es: 'Para este puesto ofrezco sobre todo: ', it: 'Per questa posizione offro soprattutto: ', fr: 'Pour ce poste, j’apporte notamment : ',
};
const MAX_OFFER = 6;
const LINKED = /^(dale|take|taky|pote|pak|nasledne|zaroven|navic|tam|tato|tyto|toto|zde|diky|potom|tiez|okrem|this|these|also|then|additionally|there|moreover|dabei|ausserdem|zudem|danach|ponadto|nastepnie|tambien|ademas|inoltre|anche|ensuite|egalement|de plus)\b/;
const sentencesOf = (text) => (text || '').split(/(?<=[.!?])\s+(?=[A-ZÁ-Ž])/u).map((x) => x.trim()).filter(Boolean);
const cvLanguage = (data) => detectLanguage(rawCvText(data));

const byRelevance = (items, score) => items.map((text, i) => ({ text, i, points: score(text) }))
  .sort((a, b) => b.points - a.points || a.i - b.i).map((x) => x.text);

const rewriteOffline = (data, ad, found, offered) => {
  const adStems = new Set(stems(ad));
  const score = (text) => {
    const norm = normalize(text);
    return 3 * found.filter((k) => k.re.test(norm)).length + Math.min(3, stems(text).filter((w) => adStems.has(w)).length);
  };
  // Věty, které navazují na předchozí („Dále…“), se nepřehazují
  const reorder = (text) => {
    const parts = sentencesOf(text);
    return parts.length < 2 || /\n/.test(text) || parts.some((p) => LINKED.test(normalize(p))) ? text : byRelevance(parts, score).join(' ');
  };
  const [first = '', ...others] = sentencesOf(data.personal.summary);
  const rest = others.join(' ');
  const intro = /\n/.test(data.personal.summary || '') ? data.personal.summary : [first, reorder(rest)].filter(Boolean).join(' ');
  const known = normalize(data.personal.summary);
  const fresh = offered.filter((n) => !mentions(known, n)).slice(0, MAX_OFFER);
  const closed = intro && !/[.!?…]\s*$/.test(intro) ? `${intro}.` : intro;
  return {
    summary: fresh.length ? [closed, `${OFFER[cvLanguage(data)] || OFFER.en}${fresh.join(', ')}.`].filter(Boolean).join(' ') : intro,
    experience: data.experience.map((e, index) => ({
      index, description: reorder(e.description), achievements: byRelevance((e.achievements || []).map((a) => a.name).filter(Boolean), score),
    })),
  };
};

/** Název dovednosti v jazyce životopisu */
export const inCvLanguage = (data, name) => makeT(cvLanguage(data))(name);

export const analyzeOffline = (data, adText, adTitle = '', confirmed = []) => {
  const ad = normalize(`${adTitle}\n${adText}`);
  const skills = normalize(data.skills.map((s) => s.name).join('\n'));
  const body = cvBodyText(data);
  const found = KNOWN.map(({ name, re }) => ({ name, at: ad.search(re), re })).filter((k) => k.at >= 0);
  const requirements = found.map(({ name, at, re }) => {
    const line = ad.slice(ad.lastIndexOf('\n', at) + 1, (ad.indexOf('\n', at + 1) + 1 || ad.length + 1) - 1);
    const before = re.test(skills) ? 'full' : re.test(body) ? 'partial' : 'missing';
    return { name, importance: line.length < 200 && NICE_RE.test(line) ? 'nice' : 'must', before, after: before === 'partial' ? 'full' : before };
  });
  // Dovednosti z životopisu, které inzerát zmiňuje, ale slovník je nezná
  data.skills.forEach((s) => {
    if (mentions(ad, s.name) && !found.some((k) => k.re.test(normalize(s.name)))) {
      requirements.push({ name: s.name, importance: 'must', before: 'full', after: 'full' });
    }
  });
  const field = fieldRequirement(data, adTitle);
  if (field) requirements.unshift(field);
  // Kdo má životopis česky, česky umí
  requirements.filter((r) => r.name === 'Čeština' && /[ěřů]/i.test(rawCvText(data)))
    .forEach((r) => { r.before = 'full'; r.after = 'full'; });
  const isRelevant = (s) => mentions(ad, s.name) || found.some((k) => k.re.test(normalize(s.name)));
  const order = data.skills.map((s, i) => i);
  const skillOrder = [...order.filter((i) => isRelevant(data.skills[i])), ...order.filter((i) => !isRelevant(data.skills[i]))];
  const addSkills = requirements.filter((r) => r.before === 'partial' && !r.fixed).map((r) => inCvLanguage(data, r.name));
  const relevantSkills = data.skills.map((s) => s.name).filter((name) => isRelevant({ name }));
  const offered = [...new Set([...relevantSkills, ...addSkills, ...confirmed.map((n) => inCvLanguage(data, n))])];
  return { requirements, title: null, ...rewriteOffline(data, `${adTitle}\n${adText}`, found, offered), skillOrder, addSkills };
};
