import React, { useState, useRef, useEffect } from 'react';
import { Search, ExternalLink, Wand2 } from 'lucide-react';
import ApiKeyBox, { useApiKey } from '../ai/ApiKeyBox';
import { portalLinks } from './portals';
import { findJobs, rateJobs, defaultCountry, countryName, COUNTRIES, PAGE_SIZE } from './freeSearch';
import { scoreOf, isThin } from './score';
import { Modal, Busy, Note, ScorePair } from './parts';

// Výsledky zůstanou i po přepnutí do okna Přizpůsobit a zpět (state drží App)
export default function JobSearchDialog({ t, lang, data, search, onSearchChange, onClose, onTailor }) {
  const [apiKey, setApiKey] = useApiKey();
  const { keywords, area, jobs, shown = PAGE_SIZE, country = defaultCountry(lang) } = search;
  const [busy, setBusy] = useState('');
  const [progress, setProgress] = useState('');
  const isDesktop = Boolean(window.cvDesktop);
  const [error, setError] = useState('');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const change = (patch) => onSearchChange({ ...search, ...patch });

  const rank = (j) => (scoreOf(j.requirements, 'after') ?? -1) * (isThin(j.requirements) ? 0.8 : 1); // nejisté známky níž
  const byMatch = (list) => [...list].sort((a, b) => rank(b) - rank(a));

  const run = async (task) => {
    setError('');
    setProgress('');
    setBusy('Hledám inzeráty na internetu…');
    change({ jobs: null });
    try {
      await task();
    } catch (err) {
      if (alive.current) setError(t(err.message || String(err)));
    }
    if (alive.current) setBusy('');
  };

  const submit = (e) => {
    e.preventDefault();
    if (!keywords.trim() || !isDesktop) return;
    run(async () => {
      const found = await findJobs({ country, keywords, area });
      if (!alive.current) return;
      setBusy('Hodnotím, jak se na ně hodíte…');
      const rated = await rateJobs(data, found, (done, total) => alive.current && setProgress(`${done} / ${total}`));
      if (alive.current) change({ jobs: byMatch(rated), shown: PAGE_SIZE });
    });
  };

  const searchWithAI = () => run(async () => {
    const { searchJobsWithAI } = await import('./aiJobs');
    const found = await searchJobsWithAI({
      apiKey, data, keywords: keywords.trim(), area: area.trim(),
      onProgress: () => alive.current && setBusy('Hodnotím, jak se na ně hodíte…'),
    });
    if (alive.current) change({ jobs: byMatch(found), shown: PAGE_SIZE });
  });

  return (
    <Modal title={t('Hledat práci')} onClose={onClose} t={t}>
      {busy ? <Busy>{t(busy)} {progress}</Busy> : (
        <>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="block text-sm font-medium text-gray-700">
                {t('Klíčová slova')}
                <input type="text" value={keywords} onChange={(e) => change({ keywords: e.target.value })} placeholder={t('např. účetní, React')} className="mt-1 w-full p-2 border border-gray-300 rounded-md font-normal" />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                {t('Oblast')}
                <input type="text" value={area} onChange={(e) => change({ area: e.target.value })} placeholder={t('např. Brno')} className="mt-1 w-full p-2 border border-gray-300 rounded-md font-normal" />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                {t('Kde hledat')}
                <select value={country} onChange={(e) => change({ country: e.target.value })} className="mt-1 w-full p-2 border border-gray-300 rounded-md font-normal bg-white">
                  {COUNTRIES.map((c) => ({ c, name: countryName(c, lang) })).sort((a, b) => a.name.localeCompare(b.name, lang === 'us' ? 'en' : lang))
                    .map(({ c, name }) => <option key={c} value={c}>{name}</option>)}
                </select>
              </label>
            </div>
            {!isDesktop && <Note>{t('Hledání bez klíče funguje jen v nainstalované aplikaci, prohlížeč načítání z portálů nedovolí.')}</Note>}
            {error && <Note tone="red">{error}</Note>}
            <div className="flex justify-end">
              <button type="submit" disabled={!keywords.trim() || !isDesktop} className="flex items-center gap-2 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-medium"><Search size={16} /> {t('Najít a ohodnotit')}</button>
            </div>
          </form>

          {keywords.trim() && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-gray-600">{t('Otevřít hledání na portálu:')}</span>
              {portalLinks(keywords, area, lang).map((p) => (
                <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-blue-700">{p.name} <ExternalLink size={12} /></a>
              ))}
            </div>
          )}

          {jobs && jobs.length === 0 && <Note>{t('Nic jsme nenašli. Zkuste obecnější slova nebo větší oblast.')}</Note>}
          {jobs && jobs.length > 0 && (
            <section className="space-y-3">
              <p className="text-xs text-gray-500">{t('Známky jsou orientační. Podrobnosti a návrh úprav uvidíte po kliknutí na Přizpůsobit.')}</p>
              {jobs.slice(0, shown).map((j) => (
                <article key={j.url} className="rounded-lg border border-gray-200 p-3 space-y-2">
                  <div>
                    <a href={j.url} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 hover:underline">{j.title}</a>
                    <div className="text-sm text-gray-600">{[j.company, j.location, j.source || new URL(j.url).hostname.replace(/^www\./, '')].filter(Boolean).join(' · ')}</div>
                  </div>
                  {j.note && <p className="text-sm text-gray-700">{j.note}</p>}
                  {isThin(j.requirements) && <p className="text-xs text-amber-700">{t('Inzerát uvádí málo požadavků, známka je nejistá.')}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <ScorePair requirements={j.requirements} t={t} />
                    <button onClick={() => onTailor(j)} className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-purple-600 hover:bg-purple-700 text-white text-sm"><Wand2 size={15} /> {t('Přizpůsobit')}</button>
                  </div>
                </article>
              ))}
              {jobs.length > shown && (
                <button type="button" onClick={() => change({ shown: shown + PAGE_SIZE })} className="w-full py-2 rounded-md bg-gray-100 hover:bg-gray-200 text-sm text-gray-700">{t('Načíst další inzeráty')} ({jobs.length - shown})</button>
              )}
            </section>
          )}

          <details className="text-sm">
            <summary className="cursor-pointer text-gray-600">{t('Přesnější hledání pomocí AI (nepovinné)')}</summary>
            <div className="mt-2 space-y-2">
              <ApiKeyBox t={t} apiKey={apiKey} onChange={setApiKey}>
                {t('S API klíčem hledá AI na celém internetu a hodnotí přesněji. Platí se tokeny i samotné vyhledávání.')}
              </ApiKeyBox>
              <div className="flex justify-end">
                <button type="button" onClick={searchWithAI} disabled={!keywords.trim() || !apiKey} className="flex items-center gap-2 px-4 py-2 rounded-md bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white text-sm font-medium"><Search size={16} /> {t('Hledat pomocí AI')}</button>
              </div>
            </div>
          </details>
        </>
      )}
    </Modal>
  );
}
