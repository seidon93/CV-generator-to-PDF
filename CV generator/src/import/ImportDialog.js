import React, { useState, useRef } from 'react';
import { X, Upload, Loader2, Sparkles, AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { importResume } from './importResume';
import { ACCEPTED_FILES, FORMAT_LABELS } from './extractText';
import { LANGUAGE_NAMES } from './languages';

const API_KEY_STORAGE_KEY = 'cv-generator-anthropic-key';
const USE_AI_STORAGE_KEY = 'cv-generator-use-ai';

const languageLabel = (code, t) => {
  if (!code) return '—';
  return LANGUAGE_NAMES[code] ? t(LANGUAGE_NAMES[code]) : code.toUpperCase();
};

const Stat = ({ label, value }) => (
  <div className="flex justify-between py-1.5 border-b border-gray-100 last:border-0 text-sm">
    <span className="text-gray-600">{label}</span>
    <span className="font-semibold text-gray-800 text-right ml-4">{value}</span>
  </div>
);

export default function ImportDialog({ onClose, onApply, t = (s) => s }) {
  const [step, setStep] = useState('select'); // select | processing | review | error
  const [useAI, setUseAI] = useState(() => localStorage.getItem(USE_AI_STORAGE_KEY) === 'true');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(API_KEY_STORAGE_KEY) || '');
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const changeUseAI = (value) => {
    setUseAI(value);
    localStorage.setItem(USE_AI_STORAGE_KEY, String(value));
  };

  const changeApiKey = (value) => {
    setApiKey(value);
    if (value) localStorage.setItem(API_KEY_STORAGE_KEY, value.trim());
    else localStorage.removeItem(API_KEY_STORAGE_KEY);
  };

  const handleFile = async (file) => {
    if (!file) return;
    setFileName(file.name);
    setStep('processing');
    setError('');
    try {
      const res = await importResume(file, { useAI, apiKey: apiKey.trim() });
      setResult(res);
      setStep('review');
    } catch (err) {
      setError(t(err.message || String(err)));
      setStep('error');
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const d = result && result.data;
  const fullName = d && d.personal ? `${d.personal.firstName || ''} ${d.personal.lastName || ''}`.trim() : '';
  const count = (arr) => (Array.isArray(arr) ? arr.length : 0);
  const aiMissingKey = useAI && !apiKey.trim();

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={t('Importovat životopis')}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-bold text-gray-800">{t('Importovat životopis')}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100 text-gray-500" aria-label={t('Zavřít')}><X size={20} /></button>
        </div>

        <div className="p-5 space-y-4">
          {step === 'select' && (
            <>
              <p className="text-sm text-gray-600">
                {t('Nahrajte hotový životopis v jakémkoli jazyce. Aplikace rozpozná jazyk a formát souboru a sama roztřídí údaje do sekcí (osobní údaje, zkušenosti, vzdělání, dovednosti, kurzy).')}
              </p>

              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                onClick={() => inputRef.current && inputRef.current.click()}
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'}`}
              >
                <Upload className="mx-auto text-blue-600 mb-2" size={28} />
                <div className="font-medium text-gray-800">{t('Přetáhněte soubor sem, nebo klikněte')}</div>
                <div className="text-xs text-gray-500 mt-1">{t('PDF, Word (.docx), text (.txt) nebo JSON z této aplikace')}</div>
                <input ref={inputRef} type="file" accept={ACCEPTED_FILES} className="hidden" onChange={(e) => handleFile(e.target.files[0])} data-testid="import-file-input" />
              </div>

              <div className="rounded-lg border border-gray-200 p-3 space-y-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={useAI} onChange={(e) => changeUseAI(e.target.checked)} className="mt-1 rounded text-blue-600 w-4 h-4" />
                  <span>
                    <span className="flex items-center gap-1 font-medium text-gray-800 text-sm"><Sparkles size={15} className="text-purple-600" /> {t('Přesnější rozpoznání pomocí AI (Claude)')}</span>
                    <span className="block text-xs text-gray-500 mt-0.5">{t('Zvládne jakékoli rozložení i naskenované PDF. Potřebuje internet a vlastní API klíč; jedno rozpoznání stojí zhruba korunu. Bez AI běží rozpoznání offline přímo v počítači.')}</span>
                  </span>
                </label>
                {useAI && (
                  <div className="pl-6 space-y-1">
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => changeApiKey(e.target.value)}
                      placeholder={t('Anthropic API klíč (sk-ant-…)')}
                      className="w-full p-2 border border-gray-300 rounded-md text-sm"
                      autoComplete="off"
                    />
                    <p className="text-xs text-gray-500">
                      {t('Klíč vytvoříte v Claude Console na platform.claude.com. Uloží se jen v tomto počítači. Obsah životopisu se při rozpoznání odešle společnosti Anthropic.')}
                    </p>
                    {aiMissingKey && <p className="text-xs text-amber-700">{t('Bez API klíče se použije offline rozpoznání.')}</p>}
                  </div>
                )}
              </div>
            </>
          )}

          {step === 'processing' && (
            <div className="py-10 text-center">
              <Loader2 className="mx-auto animate-spin text-blue-600 mb-3" size={32} />
              <div className="font-medium text-gray-800">{useAI && apiKey.trim() ? t('Claude čte životopis a třídí údaje…') : t('Čtu soubor a třídím údaje…')}</div>
              <div className="text-xs text-gray-500 mt-1">{fileName}</div>
            </div>
          )}

          {step === 'error' && (
            <div className="space-y-4">
              <div className="flex gap-2 p-3 rounded-lg bg-red-50 text-red-800 text-sm">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <div><div className="font-semibold mb-0.5">{t('Import se nepovedl')}</div>{error}</div>
              </div>
              <button onClick={() => setStep('select')} className="px-4 py-2 rounded-md bg-gray-200 hover:bg-gray-300 text-sm">{t('Zkusit jiný soubor')}</button>
            </div>
          )}

          {step === 'review' && result && (
            <div className="space-y-4">
              <div className="flex gap-2 p-3 rounded-lg bg-green-50 text-green-800 text-sm">
                <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">{t('Hotovo, zkontrolujte, co se našlo')}</div>
                  <div className="flex items-center gap-1 text-xs mt-0.5"><FileText size={12} /> {fileName}</div>
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 px-3 py-1">
                <Stat label={t('Formát souboru')} value={t(FORMAT_LABELS[result.format] || result.format)} />
                {result.method !== 'json' && <Stat label={t('Jazyk životopisu')} value={languageLabel(result.language, t)} />}
                <Stat label={t('Způsob rozpoznání')} value={result.method === 'ai' ? t('AI (Claude)') : result.method === 'json' ? t('Uložená data') : t('Offline')} />
                <Stat label={t('Jméno')} value={fullName || '—'} />
                <Stat label={t('Pozice')} value={(d.personal && d.personal.title) || '—'} />
                <Stat label={t('E-mail / telefon')} value={[d.personal && d.personal.email, d.personal && d.personal.phone].filter(Boolean).join(', ') || '—'} />
                <Stat label={t('Odkazy')} value={count(d.customLinks)} />
                <Stat label={t('Pracovní zkušenosti')} value={count(d.experience)} />
                <Stat label={t('Vzdělání')} value={count(d.education)} />
                <Stat label={t('Dovednosti a jazyky')} value={count(d.skills)} />
                <Stat label={t('Kurzy a Certifikáty')} value={count(d.courses)} />
              </div>

              {result.warnings.map((w) => (
                <div key={w.text} className="flex gap-2 p-3 rounded-lg bg-amber-50 text-amber-800 text-sm">
                  <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                  <div>{t(w.text)}{w.detail ? ` (${t(w.detail)})` : ''}</div>
                </div>
              ))}

              <p className="text-xs text-gray-500">{t('Současné údaje životopisu se nahradí, nastavený vzhled zůstane. Všechno pak můžete upravit ve formuláři.')}</p>

              <div className="flex flex-wrap justify-end gap-2">
                <button onClick={() => setStep('select')} className="px-4 py-2 rounded-md bg-gray-200 hover:bg-gray-300 text-sm">{t('Jiný soubor')}</button>
                <button onClick={() => onApply(result)} className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium">{t('Použít údaje')}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
