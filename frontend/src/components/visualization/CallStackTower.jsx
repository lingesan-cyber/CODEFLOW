import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CallStackTower({ callStack }) {
  const frames = callStack?.length > 0 ? callStack : [{ funcName: '__main__', line: 0 }];
  const displayFrames = frames.slice(-6);
  const hasMore = frames.length > 6;

  return (
    <div className="flex flex-col-reverse gap-1.5" role="list" aria-label="Call stack">
      {hasMore && (
        <div className="text-center text-[10px] text-slate-500 py-1">...</div>
      )}
      <AnimatePresence mode="popLayout">
        {displayFrames.map((frame, i) => {
          const isTop = i === displayFrames.length - 1;
          return (
            <motion.div
              key={frame.funcName + frame.line}
              layout
              initial={{ y: -30, opacity: 0, scale: 0.9 }}
              animate={{
                y: 0,
                opacity: 1,
                scale: 1,
                boxShadow: isTop
                  ? '0 4px 12px rgba(13, 148, 136, 0.3)'
                  : '0 1px 3px rgba(0,0,0,0.2)',
              }}
              exit={{ y: -30, opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              role="listitem"
              aria-label={`Function ${frame.funcName} at line ${frame.line}`}
              className={`rounded-lg border px-2.5 py-2 text-center
                ${isTop
                  ? 'bg-accent/15 border-accent text-accent-light'
                  : 'bg-surface-lighter/50 border-surface-lighter text-slate-300'
                }`}
            >
              <div className={`font-mono text-xs font-semibold truncate ${isTop ? 'text-accent-light' : ''}`}>
                {frame.funcName}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                line {frame.line}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
