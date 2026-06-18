import React from 'react';
import { motion } from 'framer-motion';

const EVENT_ICONS = {
  line: { icon: '▶', color: 'text-accent' },
  call: { icon: '⬇', color: 'text-blue-400' },
  return: { icon: '⬆', color: 'text-purple-400' },
  exception: { icon: '⚠', color: 'text-red-400' },
  loop_iter: { icon: '🔄', color: 'text-amber-400' },
};

export default function StepExplainer({ explanation, event, lineNumber, isLoading }) {
  if (isLoading) {
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-4 bg-surface-lighter rounded w-3/4" />
        <div className="h-4 bg-surface-lighter rounded w-1/2" />
        <div className="h-3 bg-surface-lighter rounded w-1/3" />
      </div>
    );
  }

  if (!explanation && !event) {
    return (
      <div className="flex items-center justify-center h-full text-slate-600 text-sm">
        Step through execution to see explanations here
      </div>
    );
  }

  const eventInfo = EVENT_ICONS[event] || EVENT_ICONS.line;

  return (
    <motion.div
      key={explanation}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="bg-surface-light rounded-lg border border-surface-lighter p-4"
    >
      <div className="flex items-start gap-3">
        <span className={`text-lg ${eventInfo.color} shrink-0 mt-0.5`}>
          {eventInfo.icon}
        </span>
        <div>
          <p className="text-lg leading-relaxed text-slate-100 font-medium">
            {explanation || 'No explanation available.'}
          </p>
          <div className="flex items-center gap-2 mt-2">
            {lineNumber && (
              <span className="text-[11px] text-slate-500 bg-surface-lighter px-2 py-0.5 rounded">
                Line {lineNumber}
              </span>
            )}
            {event && (
              <span className="text-[11px] text-slate-500 bg-surface-lighter px-2 py-0.5 rounded uppercase">
                {event}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
