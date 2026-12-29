// Přizpůsobení životopisu inzerátu. AI i offline režim vrátí jen návrh;
// co se smí změnit, určuje tenhle soubor. Jméno, kontakty, firmy, pozice, školy, kurzy a data se nikdy nemění.
import { normalizeRequirement } from './score';
import { normalize } from '../import/languages';
import { inventedSkills, hasEvidence } from './keywords';

let nextId = Date.now();
const id = () => { nextId += 1; return nextId; };

const clean = (s) => (s || '').trim();
// Délka praxe psaná slovy („pětiletá“, „deset let“, „five years“)
const DURATION_RE = /\b(?:(?:jedn|dvou|dvaceti|tri|ctyr|peti|sesti|sedmi|osmi|deviti|deseti|patnacti|mnoha|vice|dlouho)let\w*|(?:dva|tri|ctyri|pet|sest|sedm|osm|devet|deset|patnact|dvacet|mnoho|dve|styri|sedem|osem|desat|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|many|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|dwa|trzy|cztery|piec|szesc|dziesiec|cinco|diez|cinque|dieci|cinq|dix) (?:let|roky|rokov|years?|jahren?|lat|lata|anos|anni|ans))\b/g;
const durationsIn = (text) => normalize(text).match(DURATION_RE) || [];
const numbersIn = (text) => (text || '').match(/\d+(?:[.,]\d+)*/g) || [];

/** Podklady pro AI: bez jména, kontaktů, odkazů a fotky. */
export const cvForAI = (data) => ({
  title: data.personal.title,
  summary: data.personal.summary,
  experience: data.experience.map((e, index) => ({
    index, title: e.title, company: e.company, from: e.startDate, to: e.endDate,
    description: e.description, achievements: (e.achievements || []).map((a) => a.name).filter(Boolean),
  })),
  education: data.education.map((e) => ({
    degree: e.degree, school: e.school, from: e.startDate, to: e.endDate,
    description: e.description, achievements: (e.achievements || []).map((a) => a.name).filter(Boolean),
  })),
  skills: data.skills.map((s, index) => ({ index, name: s.name, level: s.level })),
  courses: data.courses.map(({ name, institution, year }) => ({ name, institution, year })),
});

/**
 * Z návrhu udělá seznam změn k odsouhlasení: [{ key, label, before, after }].
 * Text s číslem, délkou praxe nebo technologií, které v původním životopisu nejsou, se zahodí.
 */
export const buildChanges = (data, plan, confirmed = []) => {
  // Potvrzené dovednosti uživatel opravdu má, takže se v textu objevit smějí
  const evidence = { ...data, skills: [...data.skills, ...confirmed.map((name) => ({ name }))] };
  const cv = cvForAI(data);
  // Bez pořadových čísel a úrovní dovedností – ty nejsou tvrzením v životopisu
  const known = new Set(numbersIn(JSON.stringify([
    cv.title, cv.summary, cv.experience.map(({ index, ...e }) => e), cv.education, cv.skills.map((x) => x.name), cv.courses,
  ])));
  const durations = durationsIn(JSON.stringify(cv));
  const grounded = (text) => numbersIn(text).every((n) => known.has(n))
    && durationsIn(text).every((d) => durations.includes(d)) && !inventedSkills(evidence, text).length;
  const changes = [];
  let rejected = 0;
  const propose = (change, text) => {
    if (!clean(text) || clean(text) === clean(change.before)) return;
    if (grounded(text)) changes.push(change); else rejected += 1;
  };

  propose({ key: 'title', label: 'Titulek pod jménem', before: data.personal.title, after: clean(plan.title) }, plan.title);
  propose({ key: 'summary', label: 'Profil', before: data.personal.summary, after: clean(plan.summary) }, plan.summary);

  const seen = new Set();
  plan.experience.forEach((e) => {
    const original = data.experience[e.index];
    if (!original || seen.has(e.index)) return;
    seen.add(e.index);
    const oldItems = (original.achievements || []).map((a) => a.name).filter(Boolean);
    const newItems = e.achievements.map(clean).filter(Boolean);
    const value = {
      description: clean(e.description) || original.description || '',
      achievements: newItems.length ? newItems : oldItems,
    };
    const show = (description, items) => [description, ...items.map((i) => `• ${i}`)].filter(Boolean).join('\n');
    const after = show(value.description, value.achievements);
    propose({
      key: `exp-${original.id}`, label: [original.title, original.company].filter(Boolean).join(' – '),
      before: show(original.description, oldItems), after, value,
    }, after);
  });

  const order = [...new Set(plan.skillOrder)].filter((i) => data.skills[i]);
  const full = [...order, ...data.skills.map((_, i) => i).filter((i) => !order.includes(i))];
  const added = [...new Set(plan.addSkills)].filter((n) => hasEvidence(evidence, n) && !data.skills.some((s) => s.name.toLowerCase() === n.toLowerCase()));
  if (added.length || full.some((v, i) => v !== i)) {
    changes.push({
      key: 'skills', label: 'Dovednosti',
      before: data.skills.map((s) => s.name).join(', '),
      after: [...full.map((i) => data.skills[i].name), ...added].join(', '),
      value: { order: full, added },
    });
  }
  return { changes, rejected };
};

/** Požadavky se započtením toho, co uživatel přijal a potvrdil. */
export const effectiveRequirements = (requirements, { anyAccepted, confirmed }) => requirements.map((r) => {
  if (confirmed.includes(r.name)) return { ...r, after: 'full' };
  return normalizeRequirement(anyAccepted ? r : { ...r, after: r.before });
});

export const applyTailoring = (data, changes, accepted, confirmed) => {
  const use = (key) => (accepted.includes(key) ? changes.find((c) => c.key === key) : undefined);
  const title = use('title');
  const summary = use('summary');
  const skills = use('skills');
  const ordered = skills ? skills.value.order.map((i) => data.skills[i]) : data.skills;
  const names = [...(skills ? skills.value.added : []), ...confirmed];
  const fresh = names.filter((n, i) => names.indexOf(n) === i && !data.skills.some((s) => s.name.toLowerCase() === n.toLowerCase()));
  return {
    ...data,
    personal: {
      ...data.personal,
      ...(title && { title: title.after }),
      ...(summary && { summary: summary.after }),
    },
    experience: data.experience.map((e) => {
      const change = use(`exp-${e.id}`);
      if (!change) return e;
      return { ...e, description: change.value.description, achievements: change.value.achievements.map((name) => ({ id: id(), name })) };
    }),
    skills: [...ordered, ...fresh.map((name) => ({ id: id(), name, level: 60 }))],
  };
};
