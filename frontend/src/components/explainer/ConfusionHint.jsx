import React from 'react';
import { motion } from 'framer-motion';

export default function ConfusionHint({ hint, level, onDismiss, onFocusStep, confusedStepIndex }) {
  if (!hint) return null;

  const variants = {
    1: {
      container: 'bg-blue-900/30 border border-blue-700/30 rounded-lg p-3',
      icon: '💡',
      title: 'Hint',
    },
    2: {
      container: 'bg-blue-900/40 border border-blue-600/40 rounded-xl p-4 shadow-lg',
      icon: '💡',
      title: 'Let me explain...',
    },
    3: {
      container: 'bg-blue-900/50 border border-blue-500/50 rounded-xl p-5 shadow-xl',
      icon: '🧠',
      title: "Let's break this down",
    },
  };

  const style = variants[level] || variants[1];

  return (
    <motion.div
      initial={{ x: 50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 50, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 25 }}
      className={style.container}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">{style.icon}</span>
          <span className="text-sm font-semibold text-blue-200">{style.title}</span>
        </div>
        <button
          onClick={onDismiss}
          aria-label="Dismiss hint"
          className="text-blue-300/50 hover:text-blue-200 text-xs"
        >
          ✕
        </button>
      </div>
      <p className="text-sm text-blue-100/90 leading-relaxed">{hint}</p>
      {confusedStepIndex !== null && onFocusStep && (
        <button
          onClick={() => onFocusStep(confusedStepIndex)}
          className="mt-3 text-xs text-blue-300 hover:text-blue-200 underline transition-colors"
        >
          Show me in the trace
        </button>
      )}
    </motion.div>
  );
}
