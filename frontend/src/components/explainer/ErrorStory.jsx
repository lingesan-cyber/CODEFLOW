import React from 'react';
import { motion } from 'framer-motion';

export default function ErrorStory({ error, errorLine, errorType, language, onDismiss }) {
  if (!error) return null;

  const { what, why, howToFix, encouragement } = error;

  return (
    <motion.div
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="bg-red-900/20 border border-red-700/50 rounded-lg overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 bg-red-900/30 border-b border-red-700/30">
        <div className="flex items-center gap-2">
          <span className="text-red-400 text-lg">⚠</span>
          <span className="text-red-300 font-semibold text-sm">
            Something went wrong on line {errorLine || '?'}
          </span>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="text-red-400/60 hover:text-red-300 text-xs"
          >
            ✕
          </button>
        )}
      </div>
      <div className="p-4 space-y-3">
        {what && (
          <div>
            <span className="text-xs font-semibold text-red-300 uppercase tracking-wider">🔍 What happened</span>
            <p className="text-sm text-red-200/90 mt-0.5">{what}</p>
          </div>
        )}
        {why && (
          <div>
            <span className="text-xs font-semibold text-red-300 uppercase tracking-wider">💡 Why it happened</span>
            <p className="text-sm text-red-200/90 mt-0.5">{why}</p>
          </div>
        )}
        {howToFix && (
          <div>
            <span className="text-xs font-semibold text-red-300 uppercase tracking-wider">🛠 How to fix it</span>
            <p className="text-sm text-red-200/90 mt-0.5">{howToFix}</p>
          </div>
        )}
        {encouragement && (
          <div className="pt-2 border-t border-red-700/20">
            <p className="text-sm text-green-300/80 font-medium">{encouragement}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
