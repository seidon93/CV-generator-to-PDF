import React, { useEffect } from 'react';
import { X, ArrowRight, Check, Minus, AlertTriangle, Loader2 } from 'lucide-react';
import { scoreOf, gradeOf } from './score';

const GRADE_STYLE = {
  1: 'bg-green-600', 2: 'bg-lime-600', 3: 'bg-amber-500', 4: 'bg-orange-600', 5: 'bg-red-600',
};

export const Modal = ({ title, onClose, t, children }) => {
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold text-gray-800">{title}</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100 text-gray-500" aria-label={t('Zavřít')}><X size={20} /></button>
        </div>
        <div className="p-5 space-y-4">{children}</div>
      </div>
    </div>
  );
};

export const Busy = ({ children }) => (
  <div className="py-10 text-center" role="status">
    <Loader2 className="mx-auto animate-spin text-blue-600 mb-3" size={32} />
    <div className="font-medium text-gray-800">{children}</div>
  </div>
);

export const Note = ({ tone = 'amber', children }) => (
  <div className={`flex gap-2 p-3 rounded-lg text-sm ${tone === 'red' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-800'}`} role={tone === 'red' ? 'alert' : undefined}>
    <AlertTriangle size={18} className="shrink-0 mt-0.5" /><div>{children}</div>
  </div>
);

const Score = ({ label, score, t }) => {
  const grade = gradeOf(score);
  return (
    <div className="flex items-center gap-2">
      <span className={`w-9 h-9 rounded-lg text-white font-bold text-lg flex items-center justify-center ${GRADE_STYLE[grade]}`} title={t('Známka 1–5 (1 = nejlepší shoda)')}>{grade}</span>
      <span>
        <span className="block text-xs text-gray-500">{label}</span>
        <span className="block font-bold text-gray-800 leading-tight">{score} %</span>
      </span>
    </div>
  );
};

/** Známka teď → známka po úpravě */
export const ScorePair = ({ requirements, t }) => {
  const before = scoreOf(requirements, 'before');
  if (before === null) return <span className="text-sm text-gray-500">{t('Požadavky se nepodařilo určit, shodu nejde ohodnotit.')}</span>;
  return (
    <div className="flex items-center gap-3" data-testid="score-pair">
      <Score label={t('Teď')} score={before} t={t} />
      <ArrowRight size={18} className="text-gray-400" />
      <Score label={t('Po úpravě')} score={scoreOf(requirements, 'after')} t={t} />
    </div>
  );
};

const STATUS = {
  full: { icon: Check, className: 'text-green-700', label: 'Splněno' },
  partial: { icon: Minus, className: 'text-amber-600', label: 'Částečně' },
  missing: { icon: X, className: 'text-red-600', label: 'Chybí' },
};

export const StatusIcon = ({ status, t }) => {
  const { icon: Icon, className, label } = STATUS[status];
  return <span className={className} title={t(label)} role="img" aria-label={t(label)}><Icon size={16} /></span>;
};
