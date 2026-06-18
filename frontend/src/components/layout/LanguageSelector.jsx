import React from 'react';

const LANGUAGES = [
  { id: 'python', label: 'Python', color: 'text-python', bg: 'bg-python/10', border: 'border-python/30' },
  { id: 'java', label: 'Java', color: 'text-java', bg: 'bg-java/10', border: 'border-java/30' },
  { id: 'c', label: 'C', color: 'text-c', bg: 'bg-c/10', border: 'border-c/30' },
  { id: 'cpp', label: 'C++', color: 'text-cpp', bg: 'bg-cpp/10', border: 'border-cpp/30' },
  { id: 'javascript', label: 'JavaScript', color: 'text-javascript', bg: 'bg-javascript/10', border: 'border-javascript/30' },
];

const LOGO_FALLBACK = {
  python: '🐍',
  java: '☕',
  c: '⚙',
  cpp: '⚡',
  javascript: '🟨',
};

export default function LanguageSelector({ language, onLanguageChange }) {
  const active = LANGUAGES.find((l) => l.id === language);

  return (
    <div className="h-10 flex items-center gap-1 px-2 bg-surface-light border-b border-surface-lighter shrink-0">
      <span className="text-xs text-slate-400 mr-1">Language:</span>
      <div className="flex gap-1">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.id}
            onClick={() => onLanguageChange(lang.id)}
            aria-label={`Select ${lang.label}`}
            className={`px-2 py-1 rounded text-xs font-medium transition-all duration-150
              ${language === lang.id
                ? `${lang.bg} ${lang.color} ${lang.border} border`
                : 'text-slate-400 hover:text-white hover:bg-surface-lighter'
              }`}
          >
            <span className="mr-1">{LOGO_FALLBACK[lang.id]}</span>
            {lang.label}
          </button>
        ))}
      </div>
      {active && (
        <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full ${active.bg} ${active.color} border ${active.border}`}>
          {active.label}
        </span>
      )}
    </div>
  );
}
