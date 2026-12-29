// Hodnocení shody. Počítá ho aplikace z jednotlivých požadavků, takže je vidět, z čeho vzniklo.
const POINTS = { full: 1, partial: 0.5, missing: 0 };
const WEIGHTS = { key: 4, must: 2, nice: 1 }; // key = obor pozice

/** requirements: [{ importance: 'must'|'nice', before, after }] → 0–100, nebo null bez požadavků */
export const scoreOf = (requirements, when) => {
  const total = requirements.reduce((sum, r) => sum + WEIGHTS[r.importance], 0);
  if (!total) return null;
  return Math.round((requirements.reduce((sum, r) => sum + WEIGHTS[r.importance] * POINTS[r[when]], 0) / total) * 100);
};

/** Málo požadavků = známka je nejistá. */
export const isThin = (requirements) => requirements.length > 0 && requirements.length < 3;

/** Známka jako ve škole: 1 = výborná shoda, 5 = slabá. */
export const gradeOf = (score) => {
  if (score >= 85) return 1;
  if (score >= 70) return 2;
  if (score >= 50) return 3;
  if (score >= 30) return 4;
  return 5;
};

const ORDER = ['missing', 'partial', 'full'];
/** Po úpravě nemůže být shoda horší než před ní. */
export const normalizeRequirement = (r) => ({
  ...r,
  after: ORDER.indexOf(r.after) < ORDER.indexOf(r.before) ? r.before : r.after,
});
