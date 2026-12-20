import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { LANGUAGES } from './i18n';

// Vlajky jako SVG – emoji vlajky se ve Windows nezobrazují
const FlagCZ = () => (
  <>
    <rect width="6" height="2" fill="#fff" />
    <rect y="2" width="6" height="2" fill="#D7141A" />
    <path d="M0 0 L3 2 L0 4 Z" fill="#11457E" />
  </>
);

const FlagSK = () => (
  <>
    <rect width="6" height="1.334" fill="#fff" />
    <rect y="1.333" width="6" height="1.334" fill="#0B4EA2" />
    <rect y="2.666" width="6" height="1.334" fill="#EE1C25" />
    {/* zjednodušený znak: červený štít, bílý dvojkříž, modré vrchy */}
    <path d="M1.05 0.95 H2.75 V2.35 Q2.75 3.15 1.9 3.45 Q1.05 3.15 1.05 2.35 Z" fill="#EE1C25" stroke="#fff" strokeWidth="0.12" />
    <path d="M1.82 1.15 H1.98 V2.75 H1.82 Z M1.55 1.5 H2.25 V1.64 H1.55 Z M1.45 1.95 H2.35 V2.1 H1.45 Z" fill="#fff" />
    <path d="M1.2 3.0 Q1.5 2.6 1.9 2.85 Q2.3 2.6 2.6 3.0 Q2.3 3.35 1.9 3.42 Q1.5 3.35 1.2 3.0 Z" fill="#0B4EA2" />
  </>
);

const FlagDE = () => (
  <>
    <rect width="6" height="1.334" fill="#000" />
    <rect y="1.333" width="6" height="1.334" fill="#DD0000" />
    <rect y="2.666" width="6" height="1.334" fill="#FFCE00" />
  </>
);

const FlagPL = () => (
  <>
    <rect width="6" height="2" fill="#fff" />
    <rect y="2" width="6" height="2" fill="#DC143C" />
  </>
);

const FlagGB = ({ clipId }) => (
  <g transform="scale(0.1 0.1333)">
    <clipPath id={clipId}><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
    <rect width="60" height="30" fill="#012169" />
    <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
    <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${clipId})`} stroke="#C8102E" strokeWidth="4" />
    <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
    <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
  </g>
);

const FlagUS = () => (
  <>
    {Array.from({ length: 13 }, (_, i) => (
      <rect key={i} y={(i * 4) / 13} width="6" height={4 / 13 + 0.01} fill={i % 2 ? '#fff' : '#B22234'} />
    ))}
    <rect width="2.4" height={(4 * 7) / 13} fill="#3C3B6E" />
    {[0.3, 0.75, 1.2, 1.65].map((y, r) => [0.3, 0.75, 1.2, 1.65, 2.1].filter((_, c) => (r + c) % 2 === 0).map((x) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="0.11" fill="#fff" />
    )))}
  </>
);

const Vertical = ({ colors }) => (
  <>
    {colors.map((c, i) => <rect key={c} x={i * 2} width="2.01" height="4" fill={c} />)}
  </>
);

const FlagES = () => (
  <>
    <rect width="6" height="4" fill="#AA151B" />
    <rect y="1" width="6" height="2" fill="#F1BF00" />
  </>
);

export const Flag = ({ code, className = '' }) => {
  const clipId = `flag-${useId().replace(/:/g, '')}`;
  const body = { cs: <FlagCZ />, sk: <FlagSK />, de: <FlagDE />, pl: <FlagPL />, en: <FlagGB clipId={clipId} />, us: <FlagUS />, es: <FlagES />, it: <Vertical colors={['#009246', '#fff', '#CE2B37']} />, fr: <Vertical colors={['#0055A4', '#fff', '#EF4135']} /> }[code];
  return (
    <svg viewBox="0 0 6 4" preserveAspectRatio="none" className={`w-5 h-[14px] rounded-sm ring-1 ring-black/15 shrink-0 overflow-hidden ${className}`} aria-hidden="true">
      {body}
    </svg>
  );
};

export default function LanguageSwitcher({ lang, onChange, label }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-2.5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md text-sm font-semibold transition-colors"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current.name}`}
        title={label}
      >
        <Flag code={current.code} />
        <span>{current.short}</span>
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="absolute left-0 mt-1 w-52 bg-white rounded-lg shadow-xl border border-gray-200 py-1 z-50">
          {LANGUAGES.map((l) => (
            <li key={l.code}>
              <button
                type="button"
                role="option"
                aria-selected={l.code === lang}
                onClick={() => { onChange(l.code); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-blue-50 ${l.code === lang ? 'text-blue-700 font-semibold' : 'text-gray-700'}`}
              >
                <Flag code={l.code} />
                <span className="w-6 font-semibold">{l.short}</span>
                <span className="flex-1">{l.name}</span>
                {l.code === lang && <Check size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
