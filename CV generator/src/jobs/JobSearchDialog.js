import React, { useState, useRef, useEffect } from 'react';
import { Search, ExternalLink, Wand2 } from 'lucide-react';
import ApiKeyBox, { useApiKey } from '../ai/ApiKeyBox';
import { portalLinks } from './portals';
import { scoreOf } from './score';
import { Modal, Busy, Note, ScorePair } from './parts';

// Výsledky zůstanou i po přepnutí do okna Přizpůsobit a zpět (state drží App)
export default function JobSearchDialog({ t, lang, data, search, onSearchChange, onClose, onTailor }) {
  const [apiKey, setApiKey] = useApiKey();
  const { keywords, area, jobs } = search;
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const change = (patch) => onSearchChange({ ...search, ...patch });

  const submit = async (e) => {
    e.preventDefault();
    if (!keywords.trim() || !apiKey) return;
    setError('');
    setBusy('Hledám inzeráty na internetu…');
    try {
      const { searchJobsWithAI } = await import('./aiJobs');
      const found = await searchJobsWithAI({
        apiKey, data, keywords: keywords.trim(), area: area.trim(),
        onProgress: () => alive.current && setBusy('Hodnotím, jak se na ně hodíte…'),
      });
      if (!alive.current) return;
      const rank = (j) => scoreOf(j.requirements, 'after') ?? -1;
      change({ jobs: found.sort((a, b) => rank(b) - rank(a)) });
    } catch (err) {
      if (alive.current) setError(t(err.message || String(err)));
    }
    if (alive.current) setBusy('');
  };

  return (
    <Modal title={t('Hledat práci')} onClose={onClose} t={t}>
      {busy ? <Busy>{t(busy)}</Busy> : (
        <>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="block text-sm font-medium text-gray-700">
                {t('Klíčová slova')}
                <input type="text" value={keywords} onChange={(e) => change({ keywords: e.target.value })} placeholder={t('např. účetní, React')} className="mt-1 w-full p-2 border border-gray-300 rounded-md font-normal" />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                {t('Oblast')}
                <input type="text" value={area} onChange={(e) => change({ area: e.target.value })} placeholder={t('např. Brno')} className="mt-1 w-full p-2 border border-gray-300 rounded-md font-normal" />
              </label>
            </div>
            {error && <Note tone="red">{error}</Note>}
            <ApiKeyBox t={t} apiKey={apiKey} onChange={setApiKey}>
              {t('S API klíčem AI najde inzeráty na internetu a oznámkuje, jak se na ně hodíte. Placené jsou tokeny i samotné vyhledávání. Bez klíče otevřete hledání přímo na portálech.')}
            </ApiKeyBox>
            <div className="flex justify-end">
              <button type="submit" disabled={!keywords.trim() || !apiKey} className="flex items-center gap-2 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-medium"><Search size={16} /> {t('Najít a ohodnotit')}</button>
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
              <p className="text-xs text-gray-500">{t('Hodnocení vychází z ukázky inzerátu ve výsledcích hledání. Přesnější dostanete po kliknutí na Přizpůsobit.')}</p>
              {jobs.map((j) => (
                <article key={j.url} className="rounded-lg border border-gray-200 p-3 space-y-2">
                  <div>
                    <a href={j.url} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 hover:underline">{j.title}</a>
                    <div className="text-sm text-gray-600">{[j.company, j.location, new URL(j.url).hostname.replace(/^www\./, '')].filter(Boolean).join(' · ')}</div>
                  </div>
                  <p className="text-sm text-gray-700">{j.note}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <ScorePair requirements={j.requirements} t={t} />
                    <button onClick={() => onTailor(j.url)} className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-purple-600 hover:bg-purple-700 text-white text-sm"><Wand2 size={15} /> {t('Přizpůsobit')}</button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </Modal>
  );
}
