// Načtení inzerátu z odkazu: 1) desktopová aplikace, 2) Claude, 3) uživatel vloží text sám
export const MIN_AD_LENGTH = 200;
const MAX_AD_LENGTH = 20000;

const TRACKING = /^(utm_|fbclid|gclid|trk|refid|trackingid|searchid)/i;

/** Doplní https://, ověří adresu a odstraní sledovací parametry. Vrací null, když to není odkaz. */
export const cleanUrl = (raw) => {
  const text = (raw || '').trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return null;
    [...url.searchParams.keys()].filter((k) => TRACKING.test(k)).forEach((k) => url.searchParams.delete(k));
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
};

const blockText = (root) => {
  root.querySelectorAll('script,style,noscript,svg,nav,footer,header,form,iframe,template').forEach((n) => n.remove());
  root.querySelectorAll('br').forEach((n) => n.replaceWith('\n'));
  root.querySelectorAll('li').forEach((n) => n.prepend('- '));
  root.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,tr,section,article,dt,dd').forEach((n) => n.append('\n'));
  return (root.textContent || '').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n').trim();
};

const parseHtml = (html) => new DOMParser().parseFromString(html, 'text/html');

export const htmlToText = (html) => blockText(parseHtml(html).body);

const findPosting = (node) => {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) return node.map(findPosting).find(Boolean) || null;
  if ([].concat(node['@type'] || []).includes('JobPosting')) return node;
  return findPosting(node['@graph']);
};

/** Z HTML stránky vytáhne { title, company, text }. Většina portálů má inzerát i jako data JobPosting. */
export const extractJobAd = (html) => {
  const doc = parseHtml(html);
  const pageTitle = (doc.querySelector('h1')?.textContent || doc.title || '').replace(/\s+/g, ' ').trim();
  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    let posting = null;
    try { posting = findPosting(JSON.parse(script.textContent)); } catch { /* poškozená data přeskočíme */ }
    if (posting && posting.description) {
      // Některé weby mají popis zakódovaný dvakrát
      const once = parseHtml(String(posting.description)).body;
      const body = !once.children.length && /<\w+/.test(once.textContent) ? parseHtml(once.textContent).body : once;
      const extra = [posting.qualifications, posting.skills, posting.responsibilities]
        .flat().filter((x) => typeof x === 'string').map((x) => blockText(parseHtml(x).body));
      const text = [blockText(body), ...extra].join('\n').slice(0, MAX_AD_LENGTH);
      if (text.length >= MIN_AD_LENGTH) {
        return { title: String(posting.title || pageTitle), company: String(posting.hiringOrganization?.name || ''), text };
      }
    }
  }
  const root = doc.querySelector('main, [role="main"], article') || doc.body;
  let text = blockText(root);
  if (text.length < MIN_AD_LENGTH) text = blockText(doc.body);
  return { title: pageTitle, company: '', text: text.slice(0, MAX_AD_LENGTH) };
};

export const loadJobAd = async (rawUrl, { apiKey = '' } = {}) => {
  const url = cleanUrl(rawUrl);
  if (!url) throw new Error('Tohle nevypadá jako platný odkaz.');
  if (window.cvDesktop) {
    const res = await window.cvDesktop.fetchJobAd(url);
    if (res.ok) {
      const ad = extractJobAd(res.html);
      if (ad.text.length >= MIN_AD_LENGTH) return { ...ad, url };
    }
  }
  if (apiKey) {
    const { fetchAdWithAI } = await import('./aiJobs');
    const ad = await fetchAdWithAI({ apiKey, url });
    if (ad && ad.text.length >= MIN_AD_LENGTH) return { ...ad, text: ad.text.slice(0, MAX_AD_LENGTH), url };
  }
  throw new Error('Inzerát se z odkazu nepodařilo načíst. Zkopírujte text inzerátu a vložte ho do pole níže.');
};
