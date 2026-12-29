// Přepsání textů přes jakýkoli bezplatný AI chat: aplikace připraví zadání, uživatel vloží zpátky odpověď.
// Odpověď prochází stejnou kontrolou jako u režimu s API klíčem (viz tailor.js).
import { cvForAI } from './tailor';
import { normalizeRequirement } from './score';
import { TAILOR_RULES, UNTRUSTED } from './tailorRules';

const FORMAT = `{
  "title": "titulek pod jménem",
  "summary": "profil, 2 až 4 věty",
  "experience": [{ "index": 0, "description": "popis práce", "achievements": ["odrážka", "odrážka"] }],
  "skillOrder": [indexy všech dovedností od nejdůležitější pro inzerát],
  "addSkills": ["dovednosti, které životopis dokládá v textu, ale chybí v seznamu"],
  "requirements": [{ "name": "požadavek inzerátu, nejvýš 5 slov", "importance": "must nebo nice", "before": "full, partial nebo missing", "after": "full, partial nebo missing" }]
}`;

export const buildChatPrompt = (data, ad) => `${TAILOR_RULES}
${UNTRUSTED}

Do "experience" dej všechny pracovní zkušenosti a zachovej jejich "index". Do "requirements" dej 5 až 15 nejdůležitějších požadavků; "before" říká, jak je dokládá současný životopis, "after" jak po úpravě. Co v životopisu není, zůstává "missing".
Odpověz jen platným JSON v tomto tvaru, bez dalšího textu:
${FORMAT}

<zivotopis>
${JSON.stringify(cvForAI(data), null, 1)}
</zivotopis>

<inzerat>
${[ad.title, ad.company, ad.text].filter(Boolean).join('\n')}
</inzerat>`;

const str = (v) => (typeof v === 'string' ? v : '');
const list = (v) => (Array.isArray(v) ? v : []);
const STATUSES = ['full', 'partial', 'missing'];

export const parseChatAnswer = (answer) => {
  const from = answer.indexOf('{');
  const to = answer.lastIndexOf('}');
  let raw = null;
  const json = from >= 0 ? answer.slice(from, to + 1) : '';
  // Některé chaty při kopírování vymění rovné uvozovky za typografické
  for (const candidate of [json, json.replace(/[“”„]/g, '"')]) {
    try { raw = raw || JSON.parse(candidate); } catch { /* zkusíme další podobu */ }
  }
  if (!raw || typeof raw !== 'object' || (!str(raw.summary) && !list(raw.experience).length)) {
    throw new Error('V odpovědi jsme nenašli upravené texty. Zkopírujte celou odpověď chatu včetně složených závorek.');
  }
  return {
    title: str(raw.title),
    summary: str(raw.summary),
    experience: list(raw.experience).filter((e) => e && Number.isInteger(e.index))
      .map((e) => ({ index: e.index, description: str(e.description), achievements: list(e.achievements).map(str) })),
    skillOrder: list(raw.skillOrder).filter(Number.isInteger),
    addSkills: list(raw.addSkills).map(str).filter(Boolean),
    requirements: list(raw.requirements)
      .filter((r) => r && str(r.name) && STATUSES.includes(r.before) && STATUSES.includes(r.after))
      .filter((r, i, all) => all.findIndex((x) => x.name === r.name) === i).slice(0, 20)
      .map((r) => normalizeRequirement({ name: r.name, importance: r.importance === 'nice' ? 'nice' : 'must', before: r.before, after: r.after })),
  };
};
