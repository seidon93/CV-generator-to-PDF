// Offline porovnání: časté požadavky z inzerátů a jejich podoby v různých jazycích.
// Vzory se hledají v textu bez diakritiky a malými písmeny, na začátku slova.
import { normalize } from '../import/languages';

const K = (name, pattern = '') => ({ name, re: new RegExp(`(^|[^a-z0-9])(?:${pattern || normalize(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i') });
// Přesné slovo (krátké názvy, které jsou součástí jiných slov)
const W = (name, pattern) => ({ name, re: new RegExp(`(^|[^a-z0-9])(?:${pattern})(?![a-z0-9+#])`, 'i') });

const KNOWN = [
  // IT
  W('JavaScript', 'javascript|js'), W('TypeScript', 'typescript|ts'), W('React', 'react(?:\\.?js)?'), W('Angular', 'angular'), W('Vue.js', 'vue(?:\\.?js)?'),
  W('Node.js', 'node(?:\\.?js)'), W('Java', 'java'), W('Python', 'python'), W('C#', 'c#'), W('C++', 'c\\+\\+'), W('.NET', '\\.net|dotnet'), W('PHP', 'php'),
  W('Kotlin', 'kotlin'), W('Swift', 'swift'), W('SQL', 'sql|mysql|postgresql|postgres|mssql'), W('HTML/CSS', 'html5?|css3?'), W('Git', 'git|github|gitlab'),
  W('Docker', 'docker'), W('Kubernetes', 'kubernetes|k8s'), W('AWS', 'aws'), W('Azure', 'azure'), W('Linux', 'linux'), W('CI/CD', 'ci ?/ ?cd'), W('REST API', 'rest(?:ful)?(?: api)?'),
  W('Scrum / Agile', 'scrum|agile|agilni\\w*'), W('Jira', 'jira'), K('Testování softwaru', 'testovani softwaru|software test|selenium|cypress'), W('Power BI', 'power ?bi'), W('Tableau', 'tableau'),
  // Kancelář, finance
  W('Excel', 'excel\\w{0,3}'), W('MS Office', 'ms ?office|microsoft office|office 365|microsoft 365'), W('SAP', 'sap'), W('ERP', 'erp'), W('CRM', 'crm|salesforce'), W('Pohoda', 'pohod[ay]|pohode'),
  K('Účetnictví', 'ucetni|uctovni|accounting|accountant|buchhalt|ksiegow|contabil|comptab'), K('Daně / DPH', 'dph|danov\\w*|dane\\b|vat\\b|steuer|podatk'), K('Mzdy', 'mzdov|mzdy|payroll|lohnabrechnung'),
  K('Fakturace', 'faktur|invoic'), K('Controlling', 'controlling|kontroling'), K('Administrativa', 'administrativ|administration|verwaltung'),
  // Obchod, marketing, design
  K('Prodej / obchod', 'prodej|obchodni|sales|vertrieb|sprzedaz|ventas|vendit'), K('Péče o zákazníky', 'pece o zakaz|zakaznick|customer|kundenservice|obsluga klienta'), K('Vyjednávání', 'vyjednava|negotiat|verhandl'),
  K('Marketing', 'marketing'), W('SEO', 'seo'), W('PPC', 'ppc|google ads'), K('Sociální sítě', 'socialni[mc]?h? sit|social media'), K('Copywriting', 'copywrit'), W('Figma', 'figma'), W('Photoshop', 'photoshop|adobe'), W('UX / UI', 'ux|ui'),
  // Provoz, technika
  K('Projektové řízení', 'projektove rizeni|rizeni projekt|project manag|projektmanag|projektovy manaz'), K('Vedení týmu', 'vedeni (?:\\w+ )?(?:tymu|lidi)|team lead|vest tym|leadership|fuhrung'), K('Logistika', 'logisti'), K('Skladování', 'sklad(?:ov|u|nik)|warehouse|\\blager'),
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

const NICE_RE = /vyhod|nice to have|bonus|plus(?:em)?\b|advantage|von vorteil|mile widzian|vitan/;

/**
 * Offline rozbor: požadavky z inzerátu a jestli je životopis obsahuje.
 * full = je mezi dovednostmi, partial = je jen v textu (po úpravě se doplní mezi dovednosti), missing = chybí.
 */
export const analyzeOffline = (data, adText) => {
  const ad = normalize(adText);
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
  const isRelevant = (s) => mentions(ad, s.name) || found.some((k) => k.re.test(normalize(s.name)));
  const order = data.skills.map((s, i) => i);
  const skillOrder = [...order.filter((i) => isRelevant(data.skills[i])), ...order.filter((i) => !isRelevant(data.skills[i]))];
  return {
    requirements,
    title: null,
    summary: null,
    experience: [],
    skillOrder,
    addSkills: requirements.filter((r) => r.before === 'partial').map((r) => r.name),
  };
};
