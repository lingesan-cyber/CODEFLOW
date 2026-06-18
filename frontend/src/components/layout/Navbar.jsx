import React from 'react';

export default function Navbar() {
  return (
    <header className="h-12 flex items-center px-4 bg-surface-light border-b border-surface-lighter shrink-0">
      <div className="flex items-center gap-2">
        <svg className="w-6 h-6 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
        <span className="text-lg font-bold text-white tracking-tight">CodeFlow</span>
      </div>
      <span className="ml-3 text-xs text-slate-500 hidden sm:inline">
        Learn programming through visual execution
      </span>
    </header>
  );
}
