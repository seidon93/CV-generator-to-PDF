import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

// Stejné klíče používá i importní okno, takže API klíč stačí zadat jednou
const API_KEY_STORAGE_KEY = 'cv-generator-anthropic-key';

export const useApiKey = () => {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(API_KEY_STORAGE_KEY) || '');
  const change = (value) => {
    setApiKey(value);
    if (value.trim()) localStorage.setItem(API_KEY_STORAGE_KEY, value.trim());
    else localStorage.removeItem(API_KEY_STORAGE_KEY);
  };
  return [apiKey.trim(), change];
};

export default function ApiKeyBox({ t, apiKey, onChange, children }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 space-y-2">
      <div className="flex items-center gap-1 font-medium text-gray-800 text-sm"><Sparkles size={15} className="text-purple-600" /> {t('AI (Claude)')}</div>
      <p className="text-xs text-gray-500">{children}</p>
      <input
        type="password"
        value={apiKey}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('Anthropic API klíč (sk-ant-…)')}
        aria-label={t('Anthropic API klíč (sk-ant-…)')}
        className="w-full p-2 border border-gray-300 rounded-md text-sm"
        autoComplete="off"
      />
      <p className="text-xs text-gray-500">{t('Klíč vytvoříte v Claude Console na platform.claude.com. Uloží se jen v tomto počítači.')}</p>
    </div>
  );
}
