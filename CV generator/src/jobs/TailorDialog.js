import React, { useState, useRef, useEffect } from 'react';
import { Wand2, ArrowRight, Copy, ExternalLink } from 'lucide-react';
import ApiKeyBox, { useApiKey } from '../ai/ApiKeyBox';
import { loadJobAd, MIN_AD_LENGTH } from './jobAd';
import { analyzeOffline, inCvLanguage } from './keywords';
import { buildChatPrompt, parseChatAnswer } from './chat';
import { buildChanges, effectiveRequirements, applyTailoring } from './tailor';
import { Modal, Busy, Note, ScorePair, StatusIcon } from './parts';

const CHATS = [['Claude', 'https://claude.ai/new'], ['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/app']];

/** Přepsání textů přes bezplatný chat: zkopírovat zadání → vložit do chatu → vložit odpověď zpátky */
const ChatRewrite = ({ t, prompt, onAnswer }) => {
  const [copied, setCopied] = useState(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(prompt); setCopied(true); } catch { setCopied(false); }
  };
  const use = () => {
    try { onAnswer(parseChatAnswer(answer)); } catch (err) { setError(t(err.message)); }
  };
  return (
    <section className="rounded-lg border border-purple-200 bg-purple-50 p-3 space-y-3 text-sm">
      <div>
        <h3 className="font-semibold text-purple-900">{t('Přepsat texty pomocí AI zdarma')}</h3>
        <p className="text-xs text-purple-900/80">{t('Bez API klíče, přes chat, který už používáte. Zadání obsahuje váš životopis bez jména, kontaktů a fotky.')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">1.</span>
        <button type="button" onClick={copy} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-purple-600 hover:bg-purple-700 text-white"><Copy size={14} /> {copied ? t('Zkopírováno') : t('Zkopírovat zadání')}</button>
        <span>{t('a vložte ho do chatu:')}</span>
        {CHATS.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-700 hover:underline">{name} <ExternalLink size={12} /></a>)}
      </div>
      {copied === false && <textarea readOnly rows={4} value={prompt} onFocus={(e) => e.target.select()} aria-label={t('Zkopírovat zadání')} className="w-full p-2 border border-gray-300 rounded-md text-xs" />}
      <label className="block">
        <span className="font-medium">2.</span> {t('Vložte sem celou odpověď chatu')}
        <textarea rows={3} value={answer} onChange={(e) => { setAnswer(e.target.value); setError(''); }} className="mt-1 w-full p-2 border border-gray-300 rounded-md bg-white" />
      </label>
      {error && <Note tone="red">{error}</Note>}
      <button type="button" onClick={use} disabled={!answer.trim()} className="px-3 py-1.5 rounded-md bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white">{t('Načíst přepsané texty')}</button>
    </section>
  );
};

const toggle = (list, item) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

export default function TailorDialog({ t, data, initialUrl = '', initialAd = null, onClose, onApply }) {
  const [apiKey, setApiKey] = useApiKey();
  const [url, setUrl] = useState(initialAd ? initialAd.url : initialUrl);
  const [adText, setAdText] = useState(initialAd ? initialAd.text : '');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [accepted, setAccepted] = useState([]);
  const [confirmed, setConfirmed] = useState([]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const pasted = adText.trim();

  // Bez AI se potvrzená dovednost hned promítne i do návrhu profilu
  const confirm = (name) => {
    const next = toggle(confirmed, name);
    setConfirmed(next);
    if (result.method !== 'offline') return;
    const { changes, rejected } = buildChanges(data, analyzeOffline(data, result.ad.text, result.ad.title, next), next);
    const old = result.changes.map((c) => c.key);
    setAccepted((a) => [...a.filter((k) => changes.some((c) => c.key === k)), ...changes.map((c) => c.key).filter((k) => !old.includes(k))]);
    setResult({ ...result, changes, rejected });
  };

  const extraSkills = confirmed.map((n) => inCvLanguage(data, n));
  const withConfirmed = { ...data, skills: [...data.skills, ...extraSkills.map((name) => ({ name, level: 60 }))] };

  const useChatAnswer = (plan) => {
    const { changes, rejected } = buildChanges(data, { ...plan, addSkills: [...extraSkills, ...plan.addSkills] }, extraSkills);
    setAccepted(changes.map((c) => c.key));
    setConfirmed([]);
    setResult({ ...result, requirements: plan.requirements.length ? plan.requirements : result.requirements, changes, rejected, method: 'chat' });
  };

  const analyze = async (e) => {
    e.preventDefault();
    setError('');
    try {
      let ad = { title: '', company: '', text: pasted };
      if (pasted) {
        const isInitial = initialAd && pasted === initialAd.text.trim();
        if (isInitial) ad = initialAd;
        else if (pasted.length < MIN_AD_LENGTH) throw new Error('Text inzerátu je moc krátký. Vložte ho prosím celý.');
      } else {
        setBusy('Načítám inzerát…');
        ad = await loadJobAd(url, { apiKey });
      }
      if (!alive.current) return;
      setBusy('Porovnávám životopis s inzerátem…');
      let plan;
      if (apiKey) {
        const { tailorWithAI } = await import('./aiJobs');
        plan = await tailorWithAI({ apiKey, data, adText: [ad.title, ad.company, ad.text].filter(Boolean).join('\n') });
      } else {
        plan = analyzeOffline(data, ad.text, ad.title);
      }
      if (!alive.current) return;
      const { changes, rejected } = buildChanges(data, plan);
      setAccepted(changes.map((c) => c.key));
      setConfirmed([]);
      setResult({ ad, requirements: plan.requirements, changes, rejected, method: apiKey ? 'ai' : 'offline' });
    } catch (err) {
      if (alive.current) setError(t(err.message || String(err)));
    }
    if (alive.current) setBusy('');
  };

  let body;
  if (busy) {
    body = <Busy>{t(busy)}</Busy>;
  } else if (!result) {
    body = (
      <form onSubmit={analyze} className="space-y-4">
        <p className="text-sm text-gray-600">{t('Vložte odkaz na inzerát. Aplikace porovná požadavky s vaším životopisem a navrhne úpravy. Jméno, kontakty, školy, firmy, pozice a data zůstanou beze změny.')}</p>
        <label className="block text-sm font-medium text-gray-700">
          {t('Odkaz na inzerát')}
          <input type="text" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className="mt-1 w-full p-2 border border-gray-300 rounded-md font-normal" />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          {t('Nebo vložte text inzerátu')}
          <textarea rows={4} value={adText} onChange={(e) => setAdText(e.target.value)} className="mt-1 w-full p-2 border border-gray-300 rounded-md font-normal" />
        </label>
        {error && <Note tone="red">{error}</Note>}
        <ApiKeyBox t={t} apiKey={apiKey} onChange={setApiKey}>
          {t('S API klíčem AI přepíše profil a popisy práce podle inzerátu. Odešle se text životopisu bez jména, kontaktů a fotky. Bez klíče to jde také: texty se přeskládají hned a přepsat je můžete zdarma přes AI chat.')}
        </ApiKeyBox>
        <div className="flex justify-end">
          <button type="submit" disabled={!url.trim() && !pasted} className="flex items-center gap-2 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-medium"><Wand2 size={16} /> {t('Porovnat a navrhnout úpravy')}</button>
        </div>
      </form>
    );
  } else {
    const requirements = effectiveRequirements(result.requirements, { anyAccepted: accepted.length > 0, confirmed });
    const missing = result.requirements.filter((r) => r.after === 'missing' && !r.fixed);
    body = (
      <>
        {(result.ad.title || result.ad.company) && <div className="font-semibold text-gray-800">{[result.ad.title, result.ad.company].filter(Boolean).join(' – ')}</div>}
        <div className="rounded-lg border border-gray-200 p-3"><ScorePair requirements={requirements} t={t} /></div>
        {result.method === 'offline' && <Note>{t('Bez AI aplikace v profilu a popisech práce jen přeskládá věty podle inzerátu a doplní vaše dovednosti. Úplně nové formulace napíše AI, i zdarma přes chat níže.')}</Note>}
        {result.rejected > 0 && <Note>{t('Některé návrhy obsahovaly čísla, délku praxe nebo dovednosti, které ve vašem životopisu nejsou, proto se nepoužily.')}</Note>}

        {requirements.length > 0 && (
          <section>
            <h3 className="font-semibold text-gray-800 text-sm mb-1">{t('Požadavky inzerátu')}</h3>
            <ul className="text-sm divide-y divide-gray-100">
              {requirements.map((r) => (
                <li key={r.name} className="flex items-center gap-2 py-1">
                  <span className="flex-1 text-gray-700">{t(r.name)}{r.importance === 'nice' && <span className="text-xs text-gray-400"> ({t('výhodou')})</span>}</span>
                  <StatusIcon status={r.before} t={t} /><ArrowRight size={12} className="text-gray-300" /><StatusIcon status={r.after} t={t} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {missing.length > 0 && (
          <section className="rounded-lg bg-gray-50 border border-gray-200 p-3">
            <h3 className="font-semibold text-gray-800 text-sm">{t('Tohle v životopisu chybí. Umíte něco z toho?')}</h3>
            <p className="text-xs text-gray-500 mb-2">{t('Zaškrtněte jen to, co opravdu umíte. Přidá se to mezi dovednosti a úroveň si pak upravíte.')}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {missing.map((r) => (
                <label key={r.name} className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={confirmed.includes(r.name)} onChange={() => confirm(r.name)} className="rounded w-4 h-4" /> {t(r.name)}
                </label>
              ))}
            </div>
          </section>
        )}

        {result.method === 'offline' && <ChatRewrite t={t} prompt={buildChatPrompt(withConfirmed, result.ad)} onAnswer={useChatAnswer} />}

        <section className="space-y-2">
          <h3 className="font-semibold text-gray-800 text-sm">{t('Navržené změny')}</h3>
          {result.changes.length === 0 && <p className="text-sm text-gray-500">{t('Žádné změny textu nejsou potřeba.')}</p>}
          {result.changes.map((c) => (
            <div key={c.key} className={`rounded-lg border p-3 ${accepted.includes(c.key) ? 'border-blue-300' : 'border-gray-200 opacity-60'}`}>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-800 cursor-pointer">
                <input type="checkbox" checked={accepted.includes(c.key)} onChange={() => setAccepted((a) => toggle(a, c.key))} className="rounded w-4 h-4" /> {t(c.label)}
              </label>
              <div className="grid sm:grid-cols-2 gap-3 mt-2 text-xs whitespace-pre-line">
                <div className="text-gray-500"><div className="font-semibold mb-0.5">{t('Teď')}</div>{c.before || '—'}</div>
                <div className="text-gray-800"><div className="font-semibold mb-0.5">{t('Po úpravě')}</div>{c.after}</div>
              </div>
            </div>
          ))}
        </section>

        <div className="flex flex-wrap justify-end gap-2">
          <button onClick={() => setResult(null)} className="px-4 py-2 rounded-md bg-gray-200 hover:bg-gray-300 text-sm">{t('Jiný inzerát')}</button>
          <button
            disabled={!accepted.length && !confirmed.length}
            onClick={() => onApply(applyTailoring(data, result.changes, accepted, result.method === 'offline' ? extraSkills : confirmed))}
            className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-medium"
          >{t('Použít úpravy')}</button>
        </div>
      </>
    );
  }
  return <Modal title={t('Přizpůsobit životopis inzerátu')} onClose={onClose} t={t}>{body}</Modal>;
}
