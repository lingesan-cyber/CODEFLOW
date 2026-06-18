import React, { useState, useEffect } from 'react';

const RUNNING_MESSAGES = [
  'Running your code...',
  'Building trace...',
  'Generating explanations...',
];

export function CodeRunning({ isLoading }) {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => {
      setMsgIndex((i) => (i + 1) % RUNNING_MESSAGES.length);
    }, 1200);
    return () => clearInterval(interval);
  }, [isLoading]);

  if (!isLoading) return null;

  return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      <div className="w-48 h-1.5 bg-surface-lighter rounded-full overflow-hidden">
        <div className="h-full bg-accent rounded-full animate-pulse" style={{ width: '60%' }} />
      </div>
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <svg className="animate-spin w-4 h-4 text-accent" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        {RUNNING_MESSAGES[msgIndex]}
      </div>
    </div>
  );
}

export function AiThinking({ isLoading }) {
  if (!isLoading) return null;

  return (
    <div className="animate-pulse space-y-3 p-4">
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <svg className="animate-spin w-3.5 h-3.5 text-accent" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        Understanding your code...
      </div>
      <div className="h-4 bg-surface-lighter rounded w-3/4" />
      <div className="h-4 bg-surface-lighter rounded w-1/2" />
    </div>
  );
}
